import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export default function AvatarCanvas({ isSpeaking }) {
  const mountRef = useRef(null);
  const avatarRef = useRef(null);
  const isSpeakingRef = useRef(isSpeaking);
  const [cargandoModelo, setCargandoModelo] = useState(true);
  const [errorModelo, setErrorModelo] = useState(null);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    const width = currentMount.clientWidth || 300;
    const height = currentMount.clientHeight || 320;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1000);
    camera.position.set(0, 1.3, 2.2);
    camera.lookAt(0, 1.1, 0);

    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        powerPreference: 'low-power',
        precision: isMobile ? 'mediump' : 'highp',
        failIfMajorPerformanceCaveat: false
      });
    } catch (e) {
      setErrorModelo('Tu navegador móvil no soporta gráficos 3D (WebGL).');
      setCargandoModelo(false);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    currentMount.innerHTML = '';
    currentMount.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.6);
    scene.add(ambientLight);

    const frontLight = new THREE.DirectionalLight(0xffffff, 1.8);
    frontLight.position.set(0, 2, 3);
    scene.add(frontLight);

    const loader = new GLTFLoader();
    loader.load(
      './avatar.glb',
      (gltf) => {
        const avatar = gltf.scene;
        scene.add(avatar);
        avatar.position.set(0, -0.4, 0);
        avatarRef.current = avatar;
        setCargandoModelo(false);
      },
      undefined,
      (error) => {
        console.error('Error cargando avatar.glb:', error);
        setErrorModelo('No se pudo cargar el archivo avatar.glb');
        setCargandoModelo(false);
      }
    );

    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      if (avatarRef.current) {
        if (isSpeakingRef.current) {
          avatarRef.current.position.y = -0.4 + Math.sin(elapsedTime * 12) * 0.02;
          avatarRef.current.rotation.z = Math.sin(elapsedTime * 8) * 0.03;
        } else {
          avatarRef.current.position.y = -0.4;
          avatarRef.current.rotation.z = 0;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!currentMount) return;
      const newW = currentMount.clientWidth || 300;
      const newH = currentMount.clientHeight || 320;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (currentMount && renderer.domElement && currentMount.contains(renderer.domElement)) {
        currentMount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden shadow-inner bg-slate-100 flex items-center justify-center">
      <div ref={mountRef} className="w-full h-full min-h-[320px]" />
      
      {cargandoModelo && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50/90 text-slate-600 text-xs font-medium">
          Cargando a Bender...
        </div>
      )}

      {errorModelo && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-50 text-red-600 text-xs p-6 text-center">
          {errorModelo}
        </div>
      )}

      <div className="absolute bottom-3 left-3 bg-slate-900/80 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2 backdrop-blur-md shadow-sm z-10">
        <span className={`w-2.5 h-2.5 rounded-full transition-colors duration-300 ${isSpeaking ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
        <span className="font-medium">{isSpeaking ? 'Bender está hablando...' : 'Bender en espera'}</span>
      </div>
    </div>
  );
}