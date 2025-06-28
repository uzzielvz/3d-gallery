// Variables globales
let scene, camera, renderer;
let geometries = [];
let animationId;
let isAnimating = true;
let currentGeometryType = 'tetrahedron';
let wireframeMode = false;
let sizeMultiplier = 1.0;
let speedMultiplier = 1.0;
let stats = {
    fps: 0,
    frameCount: 0,
    lastTime: 0
};

// Controles de rotación
let rotationEnabled = true;
let rotationReversed = false;
let rotationAxis = 'xyz'; // x, y, z, xy, xz, yz, xyz
let rotationSpeed = 1.0;

// Controles de traslación
let translationEnabled = true;
let translationReversed = false;
let translationAxis = 'y'; // x, y, z, xy, xz, yz, xyz
let translationSpeed = 1.0;
let translationRange = 0.5;

// Configuración
const N = 50; // Número de geometrías
const baseRadius = 2; // Radio base más pequeño
const geometryTypes = {
    'tetrahedron': 'Tetraedro',
    'pyramid': 'Pirámide', 
    'octahedron': 'Octaedro',
    'cube': 'Cubo',
    'sphere': 'Esfera',
    'cylinder': 'Cilindro',
    'torus': 'Toro',
    'icosahedron': 'Icosaedro'
};

// Inicialización
function init() {
    try {
        console.log('Iniciando aplicación 3D...');
        updateStatus('Inicializando...');
        
        // Crear escena
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x1a1a2e);
        
        // Crear cámara
        camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.set(0, 0, 10);
        
        // Crear renderer
        renderer = new THREE.WebGLRenderer({ 
            antialias: true
        });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        const container = document.getElementById('container');
        container.appendChild(renderer.domElement);
        
        // Configurar controles
        setupControls();
        
        // Crear geometrías
        createGeometries();
        
        // Agregar luces
        addLights();
        
        // Ocultar loading
        document.getElementById('loading').style.display = 'none';
        
        // Controles de mouse básicos
        setupMouseControls();
        
        // Iniciar animación
        animate();
        
        // Event listener para redimensionar
        window.addEventListener('resize', onWindowResize, false);
        
        updateStatus('Listo');
        updateGeometryCount();
        
        console.log('Aplicación 3D iniciada correctamente');
        
    } catch (error) {
        console.error('Error en la inicialización:', error);
        updateStatus('Error de inicialización');
        document.getElementById('loading').innerHTML = `
            <h3>❌ Error</h3>
            <p>Error: ${error.message}</p>
            <button onclick="location.reload()">Reintentar</button>
        `;
    }
}

// Configurar controles
function setupControls() {
    const sizeSlider = document.getElementById('sizeSlider');
    const speedSlider = document.getElementById('speedSlider');
    const sizeValue = document.getElementById('sizeValue');
    const speedValue = document.getElementById('speedValue');
    const geometrySelect = document.getElementById('geometrySelect');
    
    // Slider de tamaño
    sizeSlider.addEventListener('input', function() {
        sizeMultiplier = parseFloat(this.value);
        sizeValue.textContent = sizeMultiplier.toFixed(1) + 'x';
        createGeometries();
        updateStatus(`Tamaño: ${sizeMultiplier.toFixed(1)}x`);
    });
    
    // Slider de velocidad
    speedSlider.addEventListener('input', function() {
        speedMultiplier = parseFloat(this.value);
        speedValue.textContent = speedMultiplier.toFixed(1) + 'x';
        
        // Actualizar velocidades de rotación
        geometries.forEach(geometry => {
            geometry.userData.rotationSpeed = geometry.userData.baseSpeed * speedMultiplier;
        });
        
        updateStatus(`Velocidad: ${speedMultiplier.toFixed(1)}x`);
    });
    
    // Select de geometría
    geometrySelect.addEventListener('change', function() {
        currentGeometryType = this.value;
        createGeometries();
        updateStatus(`Geometría: ${geometryTypes[currentGeometryType]}`);
    });
}

// Controles de mouse básicos
function setupMouseControls() {
    let isMouseDown = false;
    let mouseX = 0;
    let mouseY = 0;
    let rotationX = 0;
    let rotationY = 0;
    
    renderer.domElement.addEventListener('mousedown', (event) => {
        isMouseDown = true;
        mouseX = event.clientX;
        mouseY = event.clientY;
    });
    
    renderer.domElement.addEventListener('mousemove', (event) => {
        if (isMouseDown) {
            const deltaX = event.clientX - mouseX;
            const deltaY = event.clientY - mouseY;
            
            rotationY += deltaX * 0.01;
            rotationX += deltaY * 0.01;
            
            // Rotar toda la escena
            scene.rotation.y = rotationY;
            scene.rotation.x = rotationX;
            
            mouseX = event.clientX;
            mouseY = event.clientY;
        }
    });
    
    renderer.domElement.addEventListener('mouseup', () => {
        isMouseDown = false;
    });
    
    // Zoom con scroll
    renderer.domElement.addEventListener('wheel', (event) => {
        const zoomSpeed = 0.1;
        const distance = camera.position.length();
        const newDistance = distance + event.deltaY * zoomSpeed;
        
        if (newDistance > 3 && newDistance < 30) {
            camera.position.normalize().multiplyScalar(newDistance);
        }
    });
}

// Crear geometrías
function createGeometries() {
    updateStatus('Creando geometrías...');
    
    // Limpiar geometrías existentes
    geometries.forEach(geometry => {
        scene.remove(geometry);
    });
    geometries = [];
    
    // Crear geometrías en espiral desde el centro hacia afuera
    for (let i = 0; i < N; i++) {
        // Calcular posición en espiral
        const angle = (i / N) * Math.PI * 8; // 4 vueltas completas
        const radius = (i / N) * baseRadius * sizeMultiplier;
        const height = Math.sin(angle * 2) * 0.5;
        
        const x = Math.cos(angle) * radius;
        const y = height;
        const z = Math.sin(angle) * radius;
        
        // Color HSV a RGB (gradiente desde el centro)
        const hue = i / N;
        const saturation = 1;
        const lightness = 0.5 + (i / N) * 0.3; // Más claro hacia afuera
        const color = new THREE.Color().setHSL(hue, saturation, lightness);
        
        // Crear geometría según el tipo seleccionado
        const geometry = createGeometry(currentGeometryType, color, i);
        
        geometry.position.set(x, y, z);
        geometry.userData = { 
            originalPosition: { x, y, z },
            rotationSpeed: (0.01 + (i / N) * 0.02) * speedMultiplier, // Más rápido hacia afuera
            index: i,
            baseSpeed: 0.01 + (i / N) * 0.02,
            translationOffset: 0,
            translationDirection: 1
        };
        
        scene.add(geometry);
        geometries.push(geometry);
    }
    
    updateGeometryCount();
}

// Crear geometría específica
function createGeometry(type, color, index) {
    let geometry, material, mesh;
    const baseSize = 0.1 * sizeMultiplier;
    const sizeVariation = 1 + index * 0.02;
    
    switch (type) {
        case 'tetrahedron':
            geometry = new THREE.TetrahedronGeometry(baseSize * sizeVariation);
            break;
        case 'pyramid':
            geometry = new THREE.ConeGeometry(baseSize * sizeVariation, baseSize * 2 * sizeVariation, 4);
            break;
        case 'octahedron':
            geometry = new THREE.OctahedronGeometry(baseSize * sizeVariation);
            break;
        case 'cube':
            geometry = new THREE.BoxGeometry(baseSize * 2 * sizeVariation, baseSize * 2 * sizeVariation, baseSize * 2 * sizeVariation);
            break;
        case 'sphere':
            geometry = new THREE.SphereGeometry(baseSize * sizeVariation, 16, 16);
            break;
        case 'cylinder':
            geometry = new THREE.CylinderGeometry(baseSize * sizeVariation, baseSize * sizeVariation, baseSize * 3 * sizeVariation, 8);
            break;
        case 'torus':
            geometry = new THREE.TorusGeometry(baseSize * sizeVariation, baseSize * 0.3 * sizeVariation, 8, 16);
            break;
        case 'icosahedron':
            geometry = new THREE.IcosahedronGeometry(baseSize * sizeVariation);
            break;
        default:
            geometry = new THREE.BoxGeometry(baseSize * 2 * sizeVariation, baseSize * 2 * sizeVariation, baseSize * 2 * sizeVariation);
    }
    
    material = new THREE.MeshPhongMaterial({ 
        color: color,
        transparent: true,
        opacity: 0.8,
        shininess: 100,
        wireframe: wireframeMode
    });
    
    mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    
    return mesh;
}

// Agregar luces
function addLights() {
    // Luz ambiental
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    scene.add(ambientLight);
    
    // Luz direccional principal
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    // Luz puntual en el centro
    const pointLight = new THREE.PointLight(0xffffff, 0.8);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);
    
    // Luz de relleno
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
    fillLight.position.set(-5, -5, -5);
    scene.add(fillLight);
}

// Animación
function animate(currentTime = 0) {
    if (!isAnimating) return;
    
    animationId = requestAnimationFrame(animate);
    
    // Calcular FPS
    stats.frameCount++;
    if (currentTime - stats.lastTime >= 1000) {
        stats.fps = Math.round((stats.frameCount * 1000) / (currentTime - stats.lastTime));
        stats.frameCount = 0;
        stats.lastTime = currentTime;
        updateFPS();
    }
    
    // Aplicar rotación individual
    if (rotationEnabled) {
        geometries.forEach(geometry => {
            const speed = geometry.userData.rotationSpeed * rotationSpeed * (rotationReversed ? -1 : 1);
            
            if (rotationAxis.includes('x')) geometry.rotation.x += speed;
            if (rotationAxis.includes('y')) geometry.rotation.y += speed * 0.7;
            if (rotationAxis.includes('z')) geometry.rotation.z += speed * 0.3;
        });
    }
    
    // Aplicar traslación
    if (translationEnabled) {
        geometries.forEach(geometry => {
            const speed = 0.01 * translationSpeed * (translationReversed ? -1 : 1);
            geometry.userData.translationOffset += speed;
            
            const originalPos = geometry.userData.originalPosition;
            const offset = Math.sin(geometry.userData.translationOffset) * translationRange;
            
            if (translationAxis.includes('x')) geometry.position.x = originalPos.x + offset;
            if (translationAxis.includes('y')) geometry.position.y = originalPos.y + offset;
            if (translationAxis.includes('z')) geometry.position.z = originalPos.z + offset;
        });
    }
    
    // Rotar toda la escena lentamente
    scene.rotation.y += 0.002 * speedMultiplier;
    
    // Renderizar
    renderer.render(scene, camera);
}

// Controles de rotación
function toggleRotation() {
    rotationEnabled = !rotationEnabled;
    const btn = document.getElementById('rotationBtn');
    if (rotationEnabled) {
        btn.textContent = '⏸️ Pausar Rotación';
        btn.classList.remove('active');
        updateStatus('Rotación activada');
    } else {
        btn.textContent = '▶️ Reanudar Rotación';
        btn.classList.add('active');
        updateStatus('Rotación pausada');
    }
}

function reverseRotation() {
    rotationReversed = !rotationReversed;
    const btn = document.getElementById('reverseBtn');
    if (rotationReversed) {
        btn.textContent = '🔄 Normal';
        btn.classList.add('active');
        updateStatus('Rotación invertida');
    } else {
        btn.textContent = '🔄 Invertir';
        btn.classList.remove('active');
        updateStatus('Rotación normal');
    }
}

function toggleRotationAxis() {
    const axes = ['x', 'y', 'z', 'xy', 'xz', 'yz', 'xyz'];
    const currentIndex = axes.indexOf(rotationAxis);
    rotationAxis = axes[(currentIndex + 1) % axes.length];
    
    const btn = document.getElementById('axisBtn');
    btn.textContent = `📐 Eje ${rotationAxis.toUpperCase()}`;
    updateStatus(`Eje de rotación: ${rotationAxis.toUpperCase()}`);
}

function resetRotation() {
    rotationEnabled = true;
    rotationReversed = false;
    rotationAxis = 'xyz';
    
    const rotationBtn = document.getElementById('rotationBtn');
    const reverseBtn = document.getElementById('reverseBtn');
    const axisBtn = document.getElementById('axisBtn');
    
    rotationBtn.textContent = '⏸️ Pausar Rotación';
    rotationBtn.classList.remove('active');
    reverseBtn.textContent = '🔄 Invertir';
    reverseBtn.classList.remove('active');
    axisBtn.textContent = '📐 Eje XYZ';
    
    updateStatus('Rotación reseteada');
}

// Controles de traslación
function toggleTranslation() {
    translationEnabled = !translationEnabled;
    const btn = document.getElementById('translationBtn');
    if (translationEnabled) {
        btn.textContent = '⏸️ Pausar Movimiento';
        btn.classList.remove('active');
        updateStatus('Traslación activada');
    } else {
        btn.textContent = '▶️ Reanudar Movimiento';
        btn.classList.add('active');
        updateStatus('Traslación pausada');
    }
}

function reverseTranslation() {
    translationReversed = !translationReversed;
    const btn = document.getElementById('reverseTransBtn');
    if (translationReversed) {
        btn.textContent = '🔄 Normal';
        btn.classList.add('active');
        updateStatus('Traslación invertida');
    } else {
        btn.textContent = '🔄 Invertir';
        btn.classList.remove('active');
        updateStatus('Traslación normal');
    }
}

function toggleTranslationAxis() {
    const axes = ['x', 'y', 'z', 'xy', 'xz', 'yz', 'xyz'];
    const currentIndex = axes.indexOf(translationAxis);
    translationAxis = axes[(currentIndex + 1) % axes.length];
    
    const btn = document.getElementById('transAxisBtn');
    btn.textContent = `📐 Eje ${translationAxis.toUpperCase()}`;
    updateStatus(`Eje de traslación: ${translationAxis.toUpperCase()}`);
}

function resetTranslation() {
    translationEnabled = true;
    translationReversed = false;
    translationAxis = 'y';
    
    const translationBtn = document.getElementById('translationBtn');
    const reverseTransBtn = document.getElementById('reverseTransBtn');
    const transAxisBtn = document.getElementById('transAxisBtn');
    
    translationBtn.textContent = '⏸️ Pausar Movimiento';
    translationBtn.classList.remove('active');
    reverseTransBtn.textContent = '🔄 Invertir';
    reverseTransBtn.classList.remove('active');
    transAxisBtn.textContent = '📐 Eje Y';
    
    updateStatus('Traslación reseteada');
}

// Función para pausar/reanudar animación
function toggleAnimation() {
    isAnimating = !isAnimating;
    if (isAnimating) {
        animate();
        updateStatus('Animando');
    } else {
        cancelAnimationFrame(animationId);
        updateStatus('Pausado');
    }
}

// Función para resetear cámara
function resetCamera() {
    if (camera) {
        camera.position.set(0, 0, 10);
        camera.lookAt(0, 0, 0);
        scene.rotation.set(0, 0, 0);
        updateStatus('Cámara reseteada');
    }
}

// Función para cambiar modo wireframe
function toggleWireframe() {
    wireframeMode = !wireframeMode;
    geometries.forEach(geometry => {
        geometry.material.wireframe = wireframeMode;
    });
    updateStatus(wireframeMode ? 'Modo Wireframe' : 'Modo Sólido');
}

// Función para redimensionar ventana
function onWindowResize() {
    if (camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

// Funciones de utilidad para actualizar UI
function updateStatus(message) {
    const statusElement = document.getElementById('status');
    if (statusElement) {
        statusElement.textContent = message;
    }
}

function updateFPS() {
    const fpsElement = document.getElementById('fps');
    if (fpsElement) {
        fpsElement.textContent = stats.fps;
    }
}

function updateGeometryCount() {
    const countElement = document.getElementById('geometryCount');
    if (countElement) {
        countElement.textContent = geometries.length;
    }
}

// Manejo de errores global
window.addEventListener('error', (event) => {
    console.error('Error global:', event.error);
    updateStatus('Error detectado');
}); 