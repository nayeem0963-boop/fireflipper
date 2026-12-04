import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeStreet } from './street.js';
import { createCameraDirector } from './camera.js';
import { createEffects } from './effects.js';
import { createFighter } from './fighter.js';
import { createCut, sampleCut, samplePath, smooth } from './timeline.js';

function makeFinishingPass() {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('2d');
  const title=new T.CanvasTexture(canvas);
  title.colorSpace=T.SRGBColorSpace;
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  target.depthTexture=new T.DepthTexture(1,1);
  const scene=new T.Scene();
  const camera=new T.Camera();
  const material=new T.ShaderMaterial({
    uniforms:{
      picture:{value:target.texture},
      caption:{value:title},
      dimensions:{value:new T.Vector2()},
      titleOpacity:{value:0},
      sceneDepth:{value:target.depthTexture},
      focus:{value:4},
      blur:{value:0},
    },
    depthTest:false,
    depthWrite:false,
    vertexShader:`
      varying vec2 uvPosition;
      void main() {
        uvPosition=uv;
        gl_Position=vec4(position.xy,0.0,1.0);
      }
    `,
    fragmentShader:`
      uniform sampler2D picture;
      uniform sampler2D caption;
      uniform vec2 dimensions;
      uniform float titleOpacity;
      uniform sampler2D sceneDepth;
      uniform float focus;
      uniform float blur;
      #include <packing>
      varying vec2 uvPosition;
      void main() {
        vec3 color=texture2D(picture,uvPosition).rgb;
        if(blur>0.01) {
          float depth=-perspectiveDepthToViewZ(texture2D(sceneDepth,uvPosition).r,0.07,70.0);
          float softness=smoothstep(0.74,4.4,abs(depth-focus))*blur;
          vec2 spread=vec2(5.2)/dimensions;
          vec3 blurred=texture2D(picture,uvPosition+vec2(spread.x,0.0)).rgb
            +texture2D(picture,uvPosition-vec2(spread.x,0.0)).rgb
            +texture2D(picture,uvPosition+vec2(0.0,spread.y)).rgb
            +texture2D(picture,uvPosition-vec2(0.0,spread.y)).rgb;
          color=mix(color,blurred*0.25,softness);
        }
        vec2 center=(uvPosition-vec2(0.5,0.54))*dimensions;
        float vignette=smoothstep(min(dimensions.x,dimensions.y)*0.22,
          max(dimensions.x,dimensions.y)*0.67,length(center));
        color=mix(color,vec3(0.011,0.005,0.025),vignette*0.70);
        gl_FragColor=vec4(color,1.0);
        #include <tonemapping_fragment>
        vec4 label=texture2D(caption,uvPosition);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,label.rgb,label.a*titleOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),material);
  plane.frustumCulled=false;
  scene.add(plane);
  return {
    target, scene, camera, material,
    resize(width,height) {
      const {dimensions}=material.uniforms;
      dimensions.value.set(width,height);
      canvas.width=width;
      canvas.height=height;
      const baseline=height*(height>width ? .79 : .84);
      const gradient=context.createLinearGradient(0,height*.58,0,height);
      gradient.addColorStop(0,'rgba(13,8,26,0)');
      gradient.addColorStop(1,'rgba(10,6,19,.94)');
      context.fillStyle=gradient;
      context.fillRect(0,height*.58,width,height*.42);
      context.textAlign='center';
      context.fillStyle='#ffeade';
      context.font=`italic 900 ${Math.round(Math.min(width*.123,height*.122))}px system-ui, sans-serif`;
      context.fillText('FIREFLIPPER',width/2,baseline,width*.86);
      context.fillStyle='#ffac78';
      context.font=`700 ${Math.round(Math.min(width*.027,height*.027))}px monospace`;
      context.fillText('LANTERN MARKET  /  STREET FIGHT',width/2,baseline+Math.min(width,height)*.057,width*.85);
      title.needsUpdate=true;
    },
    dispose() {
      title.dispose();
      target.dispose();
      plane.geometry.dispose();
      material.dispose();
    },
  };
}

export function createShowcase(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  const gl=renderer.getContext();
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const software=debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const renderScale=software ? .50 : 1;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.00;
  const camera=new T.PerspectiveCamera(40,16/9,.07,70);
  const scene=new T.Scene();
  makeStreet(scene,software ? 512 : 2048);
  const effects=createEffects(scene);
  const directCamera=createCameraDirector(camera);
  const loader=new GLTFLoader();
  const actors=[];
  const positions={sports:new T.Vector3(),aisha:new T.Vector3()};
  let cut=createCut(60);
  const finishing=makeFinishingPass();
  finishing.target.samples=software ? 0 : 2;
  let disposed=false;

  function render(time) {
    const beat=sampleCut(cut,time);
    samplePath(beat.fight,'sports',beat.poseTime,positions.sports);
    samplePath(beat.fight,'aisha',beat.poseTime,positions.aisha);
    const focus=directCamera(beat,positions,canvas.height>canvas.width);
    if(actors.length) {
      actors[0].seek(beat.fight,beat.poseTime,positions.sports,positions.aisha);
      actors[1].seek(beat.fight,beat.poseTime,positions.aisha,positions.sports);
    }
    effects(beat,camera,positions);
    renderer.toneMappingExposure=.94+.045*beat.index+.07*beat.title;
    finishing.material.uniforms.titleOpacity.value=beat.title;
    finishing.material.uniforms.focus.value=focus;
    finishing.material.uniforms.blur.value=beat.index===5 ? .78 : beat.index===3 ?
      .54*smooth((beat.local-8.6)/.55)*(1-smooth((beat.local-10.85)/.72)) : 0;
    renderer.setRenderTarget(finishing.target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(finishing.scene,finishing.camera);
  }

  function resize(format,resolution) {
    const long=resolution===720 ? 1280 : 1920;
    const [width,height]=format==='portrait' ? [resolution,long] : [long,resolution];
    renderer.setSize(width,height,false);
    finishing.target.setSize(Math.round(width*renderScale),Math.round(height*renderScale));
    finishing.resize(width,height);
    camera.aspect=width/height;
  }

  const models=['sports-boy','aisha'].map(async(asset) => {
    const gltf=await loader.loadAsync(`${import.meta.env.BASE_URL}models/${asset}.glb`);
    if (disposed) disposeScene(gltf.scene);
    return gltf;
  });
  const ready=Promise.all(models).then((models) => {
    if(disposed) return;
    for(const [i,gltf] of models.entries()) {
      const actor=createFighter(gltf,i===0 ? 'sports' : 'aisha');
      actors.push(actor);
      scene.add(actor.anchor);
    }
  });

  return {
    ready, resize, render,
    audioPosition(x,z) {
      const dx=x-camera.position.x;
      const dz=z-camera.position.z;
      const distance=Math.hypot(dx,dz);
      const right=camera.matrixWorld.elements;
      const across=dx*right[0]+dz*right[2];
      return {
        pan:T.MathUtils.clamp(across/Math.max(2.8,distance*.76),-.83,.83),
        volume:1/(1+Math.max(0,distance-3)*.064),
      };
    },
    setDuration(duration) { cut=createCut(duration); },
    dispose() {
      disposed=true;
      for(const actor of actors) actor.dispose();
      disposeScene(scene);
      finishing.dispose();
      renderer.dispose();
    },
  };
}

function disposeScene(scene) {
  const resources=new Set();
  scene.traverse((object)=>{
    if(object.geometry) resources.add(object.geometry);
    const materials=Array.isArray(object.material) ? object.material : [object.material];
    for(const material of materials) {
      if(!material) continue;
      resources.add(material);
      for(const value of Object.values(material)) if(value?.isTexture) resources.add(value);
    }
    if(object.shadow) resources.add(object.shadow);
    if(object.skeleton) resources.add(object.skeleton);
  });
  for(const item of resources) item.dispose();
}
