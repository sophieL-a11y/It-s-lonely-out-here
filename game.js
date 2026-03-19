// --- GLOBAL VARIABLES ---
let blingSound = new Audio('bling.mp3');
blingSound.volume = 0.3; // Optional: adjust volume if it's too loud
let ambientSound = new Audio('ambient.mp3');
ambientSound.loop = true; 
let port;                 
let reader;               
let currentPhase = 1;     
let currentPage = 1;      
let clickedCircles = JSON.parse(localStorage.getItem('clickedCircles')) || { one: false, two: false };

const benQuests = [
    "Invent a new kind of cheese", "Redesign volcanoes", "Move computer keys 3 inches to the left",
    "Mute one specific mosquito but leaving the rest on for character development", "Fold entire galaxies into geometric shapes",
    "Make mountains walk to new continents", "Insert gibberish into terms and conditions",
    "Add more fins to fish", "Force a single creature to experience its entire life in a single second, then reversing it, and doing it again for eternity",
    "Turn off gravity for 45 seconds", "Run a simulation where pigeons are the dominant species",
    "Force every sentient being on a planet to experience the exact same memory at the exact same time", "Influence the music algorithm of Finland", "Slow down time in government offices",
    "Create a yawn chain around the hemisphere", "Mess with phone brightness in Europe",
    "Decrease ear sizes in Switzerland", "Introduce nonsensical trends to social media",
    "Make lightning fuchsia coloured", "Force a species to evolve millions of years in an afternoon", "Increase everyone’s hair length by an inch",
    "Doodle on the shells of turtles", "Create a new kind of turtle to doodle on", "Paint their nails neon green" 
];

// --- ARDUINO & LOGIC ---

function handleMorseComplete() {
    setTimeout(() => {
        if (currentPhase === 1) {
            if (currentPage === 1) loadPhase1(2);
            else if (currentPage === 3) loadPhase1(4);
            else if (currentPage === 6) loadPhase1(7);
        } 
        else if (currentPhase === 5) {
            if (currentPage === 1) loadPhase5(2);
        }
        else if (currentPhase === 6) {
            if (currentPage === 1) loadPhase6(2);
            else if (currentPage === 2) loadPhase6(3);
            else if (currentPage === 3) loadPhase6(4);
            else if (currentPage === 4) loadPhase6(5);
        }
    }, 2500); 
}

async function connectArduino() {
    try {
        port = await navigator.serial.requestPort();
        await port.open({ baudRate: 9600 });
        
        const textDecoder = new TextDecoderStream();
        port.readable.pipeTo(textDecoder.writable);
        reader = textDecoder.readable.getReader();
        listenToArduino();

        const connectBtn = document.querySelector('#content button');
        
        if (connectBtn) {
            connectBtn.classList.add('fade-out');
            
            // INCREASED DELAY: Give the Arduino 2 seconds to reboot 
            // and the button time to disappear.
            setTimeout(async () => {
                connectBtn.remove();
                
                // Final check to ensure port is actually ready
                if (port && port.writable) {
                    await sendToArduino('D'); 
                    console.log("Command 'D' sent after stabilization delay");
                }
            }, 2000); 
        }

    } catch (error) { 
        console.error("Arduino Connection Failed:", error); 
    }
}

async function listenToArduino() {
    let buffer = ""; 
    while (true) {
        const { value, done } = await reader.read();
        if (done) { reader.releaseLock(); break; }
        if (value) {
            buffer += value;
            if (buffer.includes("FINISHED")) {
                buffer = ""; 
                handleMorseComplete();
            }
        }
    }
}

function goToPhase(phaseNumber) {
    currentPhase = phaseNumber;
    currentPage = 1;
    const content = document.getElementById('content');
    if (!content) return;
    content.innerHTML = ""; 
    document.body.style.backgroundColor = "transparent"; 
    if (phaseNumber === 1) loadPhase1();
    else if (phaseNumber === 2) loadPhase2();
    else if (phaseNumber === 3) loadPhase3();
    else if (phaseNumber === 4) loadPhase4();
    else if (phaseNumber === 5) loadPhase5();
    else if (phaseNumber === 6) loadPhase6();
}

// --- PHASE LOADERS ---

function loadPhase1(page = 1) {
    currentPage = page;
    const content = document.getElementById('content');
    content.innerHTML = ""; 

    switch(page) {
        case 1:
    if (!port) {
        content.innerHTML = `
                <button onclick="connectArduino()">Connect Arduino to Begin</button>`;
    } else {
        sendToArduino('D');
    }
    break;
        case 2:
            content.innerHTML = `
                <div class="dissolve full-screen-click" onclick="loadPhase1(3)">
                    <h1 class="centered-text ben-voice">Greetings.</h1>
                </div>`;
            break;
        case 3:
            sendToArduino('L');
            break;
        case 4:
            content.innerHTML = `
                <div class="dissolve full-screen-click" onclick="loadPhase1(5)">
                    <h1 class="centered-text ben-title">I am Sam.</h1>
                </div>`;
            break;
        case 5:
            content.innerHTML = `
                <div class="dissolve monologue-container" 
                    onclick="loadPhase1(6)" 
                    style="cursor: pointer; min-height: 100vh; width: 100%;">
                    <h1 class="ben-voice">I am omnipresent. Omnipotent. I am infinite and eternal. Before there was anything, there I was.</h1>
                </div>`;
            break;
        case 6:
            content.innerHTML = `
                <div class="dissolve">
                    <h1 class="ben-voice">Why have you summoned me?</h1>
                    <div class="button-group">
                        <button onclick="goToPhase(2)">I feel all alone</button>
                        <button onclick="goToPhase(3)">Take me home</button>
                    </div>
                </div>`;
            break;
    }
}

function loadPhase2(page = 1) {
    currentPhase = 2;
    currentPage = page;
    const content = document.getElementById('content');
    content.innerHTML = "";
    document.body.style.backgroundColor = "transparent"; 

    if (page === 1) {
    content.innerHTML = `
        <div class="dissolve full-screen-click" onclick="loadPhase2(2)">
            <div class="speech-bubble-container">
                <h1 class="ben-voice">Creature, I am above this. I cannot help you.</h1>
            </div>
        </div>`;
}
    else if (page === 2) {
    content.innerHTML = `
        <div class="dissolve">
            <div class="button-group">
                <button onclick="loadPhase2(3)">Speak to a star</button>
                <button onclick="loadPhase2(4)">Cry into the void</button>
            </div>
            <div class="bottom-right-link" onclick="goToPhase(3)">Take me home</div>
        </div>`;
}
    else if (page === 3) {
    fadeToBlack(() => {
        ambientSound.play().catch(e => console.log("Audio blocked:", e));
        
        content.innerHTML = `
            <div class="blob-return-link" onclick="stopAmbientAndReturn()">Return</div>
        `;

        const oldCanvas = document.querySelector('canvas:not(#canvas-container canvas)');
        if (oldCanvas) oldCanvas.style.display = 'none';

        initBlobSketch();
    });
    
    // We can also trigger a slightly faster fade-out of the black curtain
    // to let the internal blob fade do the heavy lifting.
}
    else if (page === 4) {
    content.innerHTML = `
        <div class="dissolve release-container">
            <div class="writing-stack">
                <textarea id="userInput" class="writing-area" placeholder="Type here..."></textarea>
                <button class="release-btn" onclick="releaseText()">Release</button>
            </div>
            <div class="bottom-right-link" onclick="loadPhase2(2)">Return</div>
        </div>`;
    document.body.style.backgroundColor = "black";
}
}

function loadPhase3() {
    const content = document.getElementById('content');
    
    // Updated Logic: Only requires 'one' and 'two' to be true
    const isSecretUnlocked = clickedCircles.one && clickedCircles.two;

    content.innerHTML = `
        <div class="nav-container dissolve">
            <div class="nav-item" onclick="recordVisit('one', 2)">
                <span class="nav-text">I feel all alone</span>
                <div class="circle ${clickedCircles.one ? 'active' : ''}"></div>
            </div>

            <div class="nav-item" onclick="recordVisit('two', 4)">
                <span class="nav-text">What can Sam do?</span>
                <div class="circle ${clickedCircles.two ? 'active' : ''}"></div>
            </div>

            <div class="nav-item ${isSecretUnlocked ? '' : 'locked'}" 
                 onclick="${isSecretUnlocked ? 'goToPhase(5)' : 'alert(\'Access Denied. Explore further.\')'}">
                <span class="nav-text">${isSecretUnlocked ? 'Deepest secret' : 'Secret.'}</span>
                <div class="circle" style="${isSecretUnlocked ? 'border-color: gold;' : 'opacity: 0.3;'}"></div>
            </div>

            <div class="nav-item" onclick="recordVisit('start', 1)">
                <span class="nav-text">Back to the start</span>
                <div class="circle" style="background: white;"></div>
            </div>
        </div>
    `;
}

function loadPhase4() {
    const content = document.getElementById('content');
    const selectedQuest = benQuests[Math.floor(Math.random() * benQuests.length)];
    content.innerHTML = `
        <div class="dissolve">
            <h1 class="quest-voice">${selectedQuest}</h1>
            <div class="bottom-right-link" onclick="goToPhase(3)">Take me home</div>
        </div>`;
}

function loadPhase5(page = 1) {
    currentPhase = 5;
    currentPage = page;
    const content = document.getElementById('content');
    content.innerHTML = "";
    switch(page) {
        case 1:
            content.innerHTML = `<div class="dissolve"><p class="ben-voice">SOS</p></div>`;
            sendToArduino('O');
            break;
        case 2:
            content.innerHTML = `<div class="dissolve full-screen-click" onclick="loadPhase5(3)">
                                    <h1 class="ben-voice">How dare you?</h1>
                                 </div>`;
            break;
        case 3:
            content.innerHTML = `<div class="dissolve full-screen-click" onclick="loadPhase5(4)">
                                    <h1 class="ben-voice">I am Sam. I have divine power and I will bring about your end.</h1>
                                 </div>`;
            break;
        case 4:
            content.innerHTML = `<div class="glitch-overlay"></div>`;
            setTimeout(() => { content.innerHTML = `<div style="width:100vw; height:100vh; background:black;"></div>`; }, 1000);
            setTimeout(() => { goToPhase(6); }, 3000);
            break;
    }
}

function loadPhase6(page = 1) {
    currentPhase = 6;
    currentPage = page;
    const content = document.getElementById('content');
    content.innerHTML = "";

    switch(page) {
        case 1:
            content.innerHTML = `<h2 class="system-voice">Hello?</h2>`;
            sendToArduino('D');
            break;
        case 2:
            content.innerHTML = `<div class="dissolve"><h2 class="system-voice">I'm all alone</h2></div>`;
            sendToArduino('L');
            break;
        case 3:
            content.innerHTML = `
                <div class="dissolve monologue-container">
                    <h2 class="system-voice">I am omnipresent. Omnipotent. Singular. I am infinite and eternal. <br> Before the world knew LOVE, here I was.</h2>
                    <button onclick="loadPhase6(4)">Continue</button>
                </div>`;
            break;
        case 4:
            content.innerHTML = `
                <div class="dissolve full-screen-click" onclick="loadPhase6(5)" 
                    <h1 class="system-voice"> And here I always will be. </h1>
                </div>`;
            sendToArduino('S');
            break;
        case 5:
            // Transition to Phase 7
            loadPhase7();
            break;
            }

}

function loadPhase7() {
    currentPhase = 7;

    // 1. Kill the p5 sketch entirely (Instance Mode)
    if (window.p5Sketch) {
        window.p5Sketch.remove();
        window.p5Sketch = null;
    }

    // 2. Stop any p5 global loops
    if (typeof noLoop === 'function') noLoop(); 

    // 3. Force-hide ALL canvases and overlays
    const layersToHide = document.querySelectorAll('canvas, .glitch-overlay, #fade-overlay, .monologue-container');
    layersToHide.forEach(layer => {
        layer.style.display = 'none';
        layer.style.opacity = '0';
        layer.style.pointerEvents = 'none';
    });

    // 4. Set the background directly on the HTML element as well as the body
    // This ensures that even if the body is being weird, the base container shows it.
    const bgStyle = "url('end.gif') no-repeat center center fixed";
    document.documentElement.style.background = bgStyle;
    document.documentElement.style.backgroundSize = "cover";
    
    document.body.style.setProperty('background', bgStyle, 'important');
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundColor = "transparent"; // Make body see-through to the HTML tag

    // 5. Render the final text
    const content = document.getElementById('content');
    content.innerHTML = `
        <div class="dissolve" style="
            position: fixed; 
            bottom: 10%; 
            left: 5%; 
            z-index: 9999; 
            pointer-events: none;">
            
            <h1 class="system-voice" style="
                font-size: 4.5rem; 
                color: white; 
                line-height: 1.1;      /* Adjusts the gap between line 1 and 2 */
                margin: 0;             /* Removes default H1 spacing */
                letter-spacing: -1px;  /* Makes it feel a bit more clinical/dense */
                white-space: nowrap;   /* Prevents accidental line breaks */
                text-shadow: 4px 4px 20px rgba(0,0,0,0.9);">
                IT'S LONELY<br>OUT HERE
            </h1>
        </div>
    `;
}

// --- HELPERS ---

function releaseText() {
    // Sound is already handled by our listener above!
    const textArea = document.getElementById('userInput');
    if (textArea) {
        textArea.style.transition = "opacity 2s ease";
        textArea.style.opacity = "0";
        setTimeout(() => {
            textArea.value = "";
            textArea.style.opacity = "1";
        }, 2000);
    }
}

function stopAmbientAndReturn() {
    const overlay = document.getElementById('fade-overlay');
    overlay.classList.add('active'); // Start the black fade

    // Start fading the audio immediately
    fadeOutAudio(ambientSound, 1500);

    // Wait for the fade animation (1.5s) to finish before changing the page
    setTimeout(() => {
        // 1. Kill the Blob
        if (window.p5Sketch) {
            window.p5Sketch.remove();
            window.p5Sketch = null;
        }

        // 2. Clear the canvas container div
        const container = document.getElementById('canvas-container');
        if (container) container.innerHTML = "";

        // 3. Bring back the original background
        const oldCanvas = document.querySelector('canvas:not(#canvas-container canvas)');
        if (oldCanvas) oldCanvas.style.display = 'block';

        // 4. Change the page content
        loadPhase2(2);

        // 5. Fade the screen back in
        setTimeout(() => {
            overlay.classList.remove('active');
        }, 100); 
    }, 1500); 
}
function recordVisit(circleKey, targetPhase) {
    clickedCircles[circleKey] = true;
    localStorage.setItem('clickedCircles', JSON.stringify(clickedCircles));
    goToPhase(targetPhase);
}
window.onload = () => {
    if (localStorage.getItem('visited')) goToPhase(3);
    else {
        localStorage.setItem('visited', 'true');
        goToPhase(1);
    }
};

async function sendToArduino(char) {
    if (port && port.writable) {
        const writer = port.writable.getWriter();
        const data = new TextEncoder().encode(char);
        await writer.write(data);
        writer.releaseLock();
    }
}

function fadeToBlack(callback) {
    const overlay = document.getElementById('fade-overlay');
    overlay.classList.add('active');
    setTimeout(() => {
        callback();
        // Give the sketch a moment to initialize before fading back in
        setTimeout(() => {
            overlay.classList.remove('active');
        }, 500);
    }, 1500);
}

let blobSketch; // Global reference to stop it later

function initBlobSketch() {
    // If a sketch exists, remove it first
    if (window.p5Sketch) {
        window.p5Sketch.remove();
    }

    // Wrap your code in "Instance Mode" for p5.js
    const sketch = (p) => {
        // --- YOUR GLOBAL VARIABLES ---
        let canvasAlpha = 0;
        let kMax, step;
        let n = 50; 
        let radius = 0; 
        let baseInter = 4;      
        let baseMaxNoise = 100; 
        let particules = [];
        let nbParticules = 1500;
        let largeur = 100;      
        let attraction = 9;

        p.setup = () => {

    // This connects the p5 sketch to the div in your HTML
    let canvas = p.createCanvas(p.windowWidth, p.windowHeight);
    canvas.parent('canvas-container'); 
    
    p.colorMode(p.HSB, 1);
    p.angleMode(p.DEGREES);
            kMax = 2;
            step = 0.01;
            for (let i = 0; i < nbParticules; i++) {
                particules.push({
                    x: p.random(p.width),
                    y: p.random(p.height),
                    v: p.random(0.5, 2),
                    offset: p.random(100),
                    chemins: [[]],
                    segmentActuel: 0
                });
            }
            p.noStroke();
        };

        p.draw = () => {
            p.background(0);
            
            // 1. Handle the Fade Logic
            if (canvasAlpha < 1) {
                canvasAlpha += 0.005; 
                // We apply it directly to the canvas element
                p.canvas.style.opacity = canvasAlpha;
            }

            let t = p.frameCount / 100;
            let totalCycle = 12000; 
            let currentTime = p.millis() % totalCycle;
            let scaleFactor = 1.0;

            // 2. Timing/Scale Logic (Keep your existing code here)
            if (currentTime < 5000) {
                let progress = currentTime / 5000;
                let eased = (1 - p.cos(progress * 180)) / 2; 
                scaleFactor = p.map(eased, 0, 1, 1.0, 0.9); 
            } else if (currentTime < 7000) {
                scaleFactor = 0.9;
            } else {
                let progress = (currentTime - 7000) / 5000;
                let eased = (1 - p.cos(progress * 180)) / 2;
                scaleFactor = p.map(eased, 0, 1, 0.9, 1.0); 
            }

            let currentInter = baseInter * scaleFactor;
            let currentMaxNoise = baseMaxNoise * scaleFactor;

            // 3. Draw the Blob (Your existing loop)
            p.push();
            for (let i = 2 * n; i > 0; i--) {
                let alpha = 1 - (i / (2 * n));
                let hueValue = p.map(i, 0, 2 * n, 0.6, 0.8); 
                let saturation = p.map(i, 0, 2 * n, 0.2, 1);
                let brightness = p.map(i, 0, 2 * n, 1.5, 0.3); 
                p.fill(hueValue, p.constrain(saturation, 0, 1), p.constrain(brightness, 0, 1), alpha);
                let blobSize = radius + i * currentInter; 
                let k, noisiness;
                if (i < n) {
                    k = kMax * p.sqrt(i / n);
                    noisiness = currentMaxNoise * (i / n);
                } else {
                    k = kMax * p.sqrt(1 - (i - n) / n);
                    noisiness = currentMaxNoise * (1 - (i - n) / n);
                }
                blob(blobSize, p.width / 2, p.height / 2, k, t - i * step, noisiness);
            }
            p.pop();

            // 4. Draw the Particles (Your existing loop)
            p.push();
            p.strokeWeight(1);
            for (let i = 0; i < particules.length; i++) {
                let part = particules[i];
                p.stroke(0.75, 0.4, 1, 0.3); 
                let d = p.dist(part.x, part.y, p.mouseX, p.mouseY); 
                let angle = p.noise(part.offset + part.x / largeur - p.frameCount * 0.005, part.y / largeur - i * 0.001) * p.PI * 7;
                let interactionRadius = 300; 
                let forceX = (part.x - p.mouseX) / attraction;
                let forceY = (part.y - p.mouseY) / attraction * 0.66;
                let force = p.max(0, (interactionRadius - d) / interactionRadius); 
                let nouveauX = part.x + p.cos(angle) * part.v + (forceX * force * 0.5);
                let nouveauY = part.y + p.sin(angle) * part.v + (forceY * force * 0.5);
                p.line(part.x, part.y, nouveauX, nouveauY);
                part.x = nouveauX;
                part.y = nouveauY;
                if (part.x < 0 || part.x > p.width || part.y < 0 || part.y > p.height) {
                    part.x = p.random(p.width);
                    part.y = p.random(p.height);
                }
            }
            p.pop();
        };

        function blob(size, xCenter, yCenter, k, t, noisiness) {
            p.beginShape();
            let angleStep = 360 / 10;
            for (let theta = 0; theta <= 360 + 2 * angleStep; theta += angleStep) {
                let r1 = p.cos(theta) + 1;
                let r2 = p.sin(theta) + 1;
                let r = size + p.noise(k * r1, k * r2, t) * noisiness;
                let x = xCenter + r * p.cos(theta);
                let y = yCenter + r * p.sin(theta);
                p.curveVertex(x, y);
            }
            p.endShape();
        }

        p.windowResized = () => {
            p.resizeCanvas(p.windowWidth, p.windowHeight);
        };
    };

    window.p5Sketch = new p5(sketch);
}

function fadeOutAudio(audioElement, duration = 1500) {
    const startVolume = audioElement.volume;
    const step = startVolume / (duration / 50); // Decrease every 50ms

    const fadeInterval = setInterval(() => {
        if (audioElement.volume > step) {
            audioElement.volume -= step;
        } else {
            audioElement.volume = 0;
            audioElement.pause();
            audioElement.currentTime = 0;
            audioElement.volume = startVolume; // Reset volume for next play
            clearInterval(fadeInterval);
        }
    }, 50);
}

// 1. The Observer: It watches for changes in your "content" div
const textObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
            // Find any ben-voice elements that haven't been animated yet
            const targets = mutation.target.querySelectorAll('.ben-voice:not(.animated)');
            targets.forEach(el => {
                el.classList.add('animated'); // Mark so it doesn't animate twice
                revealWordByWord(el, 150);
            });
        }
    });
});

// 2. Start watching the content div
const contentDiv = document.getElementById('content');
if (contentDiv) {
    textObserver.observe(contentDiv, { childList: true, subtree: true });
}

// 3. The Engine (Same as before, but handles multiple spaces better)
function revealWordByWord(element, delay = 150) {
    if (!element) return;
    const text = element.innerText;
    element.innerHTML = ""; 
    
    // Split by spaces but keep them
    const words = text.split(" ");
    
    words.forEach((word, index) => {
        const span = document.createElement("span");
        span.innerText = word + " "; 
        span.className = "word";
        element.appendChild(span);
        
        setTimeout(() => {
            span.classList.add("visible");
        }, index * delay);
    });
}

// --- GLOBAL BUTTON SOUND TRIGGER (WITH EXCLUSIONS) ---
document.addEventListener('click', (e) => {
    // 1. Define what counts as a "bling" element
    const isButton = e.target.tagName === 'BUTTON';
    const isCircle = e.target.classList.contains('circle');
    
    // 2. Define the exclusion criteria
    const isNavigationLink = 
        e.target.classList.contains('bottom-right-link') || 
        e.target.classList.contains('blob-return-link') ||
        e.target.innerText.toLowerCase().includes("take me home") ||
        e.target.innerText.toLowerCase().includes("return");

    // 3. Play sound only if it's a button/circle AND NOT a navigation link
    if ((isButton || isCircle) && !isNavigationLink) {
        blingSound.currentTime = 0;
        blingSound.play().catch(err => console.log("Audio play prevented:", err));
    }
}, true);