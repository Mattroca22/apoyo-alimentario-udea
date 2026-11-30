import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export default function AvatarCanvas({ isSpeaking }) {
  const mountRef = useRef(null);
  const avatarRef = useRef(null);
  const [cargandoModelo, setCargandoModelo] = useState(true);
  const [errorModelo, setErrorModelo] = useState(null);

  useEffect(() => {
    const currentMount = mountRef.current;
    if (!currentMount) return;

    // 1. Escena y Cámara centrada en el torso/cabeza
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);

    const camera = new THREE.PerspectiveCamera(
      38, 
      currentMount.clientWidth / currentMount.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 1.3, 2.2);
    camera.lookAt(0, 1.1, 0);

    // Renderizador optimizado para móviles (evita saturar la GPU)
    const isMobile = /Mobi|Android/i.test(navigator.userAgent);
    const renderer = new THREE.WebGLRenderer({ 
      antialias: !isMobile, // Desactiva antialias en móviles para ganar fluidez
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: false 
    });
    
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    currentMount.appendChild(renderer.domElement);

    // 2. Iluminación profesional
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(ambientLight);

    const frontLight = new THREE.DirectionalLight(0xffffff, 1.8);
    frontLight.position.set(0, 2, 3);
    scene.add(frontLight);

    // 3. Carga del Modelo 3D
    const loader = new GLTFLoader();
    loader.load(
      '/avatar.glb',
      (gltf) => {
        const avatar = gltf.scene;
        scene.add(avatar);
        avatar.position.set(0, -0.4, 0);
        avatarRef.current = avatar;

        setCargandoModelo(false);
      },
      undefined,
      (error) => {
        console.warn('Error cargando modelo:', error);
        setErrorModelo('No se pudo cargar el archivo avatar.glb');
        setCargandoModelo(false);
      }
    );

    // 4. Animación suave
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      if (avatarRef.current) {
        if (isSpeaking) {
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
      camera.aspect = currentMount.clientWidth / currentMount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [isSpeaking]);

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden shadow-inner bg-slate-100 flex items-center justify-center">
      <div ref={mountRef} className="w-full h-full min-h-[320px]" />
      
      {cargandoModelo && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50/90 text-slate-600 text-xs font-medium">
          Cargando a Bender...
        </div>
      )}

      {errorModelo && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-50 text-red-600 text-xs p-6">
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