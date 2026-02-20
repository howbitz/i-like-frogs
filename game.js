        const canvas = document.getElementById('game-canvas');
        const ctx = canvas.getContext('2d');
        
        // Physics
        const GRAVITY = 0.6;
        const FRICTION = 0.82;
        
        // Game state
        let game = {
            running: true,
            score: 0,
            level: 1,
            crystals: 0,
            crystalsNeeded: 5,
            cameraX: 0
        };
        
        // Player
        let player = {
            x: 100, y: 400,
            width: 44, height: 78,
            vx: 0, vy: 0,
            speed: 7,
            jumpPower: -15,
            health: 100,
            maxHealth: 100,
            grounded: false,
            invincible: 0,
            facing: 'right',
            walkFrame: 0,
            skinColor: '#f5d0b5',
            hairColor: '#4a3728',
            shirtColor: '#3498db',
            pantsColor: '#2c3e50'
        };
        
        // Platforms
        let platforms = [];
        
        // Enemies
        let enemies = [];
        
        // Crystals
        let crystals = [];
        
        // Portal
        let portal = { x: 0, y: 0, width: 50, height: 70, active: false };
        
        // Particles
        let particles = [];
        
        // Level data
        const levelWidth = 2800;
        
        // Input
        let keysPressed = {};
        
        document.addEventListener('keydown', (e) => {
            keysPressed[e.code] = true;
            if ((e.code === 'Space') && player.grounded && game.running) {
                e.preventDefault();
                player.vy = player.jumpPower;
                player.grounded = false;
                createParticles(player.x + player.width/2, player.y + player.height, '#8b7355', 10);
            }
        });
        document.addEventListener('keyup', (e) => keysPressed[e.code] = false);
        
        function generateLevel(levelNum) {
            platforms = [];
            enemies = [];
            crystals = [];
            
            // Ground platform
            platforms.push({ x: -100, y: 550, width: levelWidth + 200, height: 50, type: 'ground' });
            
            // Generate platforms based on level
            const platformCount = 10 + levelNum * 2;
            for (let i = 0; i < platformCount; i++) {
                let px = 150 + i * (levelWidth / platformCount);
                let py = 180 + Math.random() * 280;
                let pw = 90 + Math.random() * 140;
                
                platforms.push({ x: px, y: py, width: pw, height: 22, type: 'platform' });
            }
            
            // Add some floating platforms higher up
            for (let i = 0; i < 5 + levelNum; i++) {
                let px = 200 + Math.random() * (levelWidth - 300);
                let py = 80 + Math.random() * 100;
                let pw = 70 + Math.random() * 90;
                
                platforms.push({ x: px, y: py, width: pw, height: 20, type: 'platform' });
            }
            
            // Generate different enemy types
            const enemyCount = 4 + levelNum * 2;
            for (let i = 0; i < enemyCount; i++) {
                let ex = 300 + Math.random() * (levelWidth - 400);
                let ey = 480;
                let enemyType = Math.random();
                
                // Some enemies on platforms
                if (Math.random() > 0.5) {
                    let plat = platforms[Math.floor(Math.random() * platforms.length)];
                    if (plat.type === 'platform') {
                        ex = plat.x + plat.width/2 - 20;
                        ey = plat.y - 40;
                    }
                }
                
                // Different enemy types based on random
                if (enemyType < 0.4) {
                    // Walker (slime)
                    enemies.push({
                        x: ex, y: ey,
                        width: 45, height: 45,
                        vx: 2 + levelNum * 0.4,
                        startX: ex - 120,
                        endX: ex + 120,
                        health: 30 + levelNum * 10,
                        color: '#e94560',
                        secondaryColor: '#c0392b',
                        damage: 15 + levelNum * 5,
                        type: 'walker',
                        animFrame: 0
                    });
                } else if (enemyType < 0.65) {
                    // Flyer (bat)
                    let fy = 120 + Math.random() * 200;
                    enemies.push({
                        x: ex, y: fy,
                        width: 40, height: 40,
                        vx: 3.5 + levelNum * 0.4,
                        startX: ex - 100,
                        endX: ex + 100,
                        startY: fy - 70,
                        endY: fy + 70,
                        health: 20 + levelNum * 8,
                        color: '#9b59b6',
                        secondaryColor: '#8e44ad',
                        damage: 12 + levelNum * 4,
                        type: 'flyer',
                        wingFrame: 0
                    });
                } else if (enemyType < 0.85) {
                    // Spiker (new - stationary with spikes)
                    enemies.push({
                        x: ex, y: ey - 20,
                        width: 50, height: 50,
                        vx: 0,
                        startX: ex,
                        endX: ex,
                        health: 40 + levelNum * 12,
                        color: '#e67e22',
                        secondaryColor: '#d35400',
                        damage: 20 + levelNum * 6,
                        type: 'spiker',
                        spikeAngle: 0
                    });
                } else {
                    // Jumper (new - hops around)
                    enemies.push({
                        x: ex, y: ey,
                        width: 42, height: 42,
                        vx: 1.5 + levelNum * 0.3,
                        vy: 0,
                        startX: ex - 80,
                        endX: ex + 80,
                        health: 25 + levelNum * 9,
                        color: '#27ae60',
                        secondaryColor: '#1e8449',
                        damage: 14 + levelNum * 5,
                        type: 'jumper',
                        jumpTimer: 0,
                        onGround: true
                    });
                }
            }
            
            // Generate crystals
            const crystalCount = game.crystalsNeeded;
            for (let i = 0; i < crystalCount; i++) {
                let cx, cy;
                
                if (Math.random() > 0.4 && platforms.length > 1) {
                    let plat = platforms[Math.floor(1 + Math.random() * (platforms.length - 1))];
                    cx = plat.x + plat.width/2 - 12;
                    cy = plat.y - 35;
                } else {
                    cx = 200 + Math.random() * (levelWidth - 300);
                    cy = 180 + Math.random() * 320;
                }
                
                crystals.push({
                    x: cx, y: cy,
                    width: 26, height: 26,
                    color: '#ffd700',
                    collected: false,
                    floatOffset: Math.random() * Math.PI * 2,
                    rotateAngle: 0
                });
            }
            
            // Portal at the end
            portal.x = levelWidth - 120;
            portal.y = 480;
            portal.active = false;
        }
        
        function createParticles(x, y, color, count) {
            for (let i = 0; i < count; i++) {
                particles.push({
                    x, y,
                    vx: (Math.random() - 0.5) * 10,
                    vy: (Math.random() - 0.5) * 10,
                    life: 20 + Math.random() * 20,
                    color,
                    size: 3 + Math.random() * 6,
                    gravity: 0.2 + Math.random() * 0.3
                });
            }
        }
        
        function update() {
            if (!game.running) return;
            
            // Player input - Arrow keys
            if (keysPressed['ArrowLeft']) {
                player.vx -= 1.2;
                player.facing = 'left';
                if (player.grounded) player.walkFrame += 0.35;
            }
            if (keysPressed['ArrowRight']) {
                player.vx += 1.2;
                player.facing = 'right';
                if (player.grounded) player.walkFrame += 0.35;
            }
            
            // Apply physics
            player.vx *= FRICTION;
            player.vy += GRAVITY;
            
            // Speed limit
            if (player.vx > player.speed) player.vx = player.speed;
            if (player.vx < -player.speed) player.vx = -player.speed;
            
            // Move player
            player.x += player.vx;
            player.y += player.vy;
            
            // Keep player in bounds
            if (player.x < 0) { player.x = 0; player.vx = 0; }
            if (player.x > levelWidth - player.width) { player.x = levelWidth - player.width; player.vx = 0; }
            
            // Fall death
            if (player.y > canvas.height + 100) {
                player.health = 0;
                gameOver();
                return;
            }
            
            // Platform collision
            player.grounded = false;
            platforms.forEach(plat => {
                if (player.x + player.width > plat.x && player.x < plat.x + plat.width &&
                    player.y + player.height > plat.y && player.y + player.height < plat.y + plat.height + 20 &&
                    player.vy >= 0) {
                    player.y = plat.y - player.height;
                    player.vy = 0;
                    player.grounded = true;
                }
            });
            
            // Update camera
            let targetCamX = player.x - canvas.width / 3;
            targetCamX = Math.max(0, Math.min(targetCamX, levelWidth - canvas.width));
            game.cameraX += (targetCamX - game.cameraX) * 0.1;
            
            // Update enemies
            enemies.forEach((enemy, ei) => {
                if (enemy.type === 'walker') {
                    enemy.x += enemy.vx;
                    enemy.animFrame += 0.15;
                    if (enemy.x > enemy.endX || enemy.x < enemy.startX) enemy.vx *= -1;
                } else if (enemy.type === 'flyer') {
                    enemy.x += enemy.vx;
                    enemy.y = enemy.startY + Math.sin(Date.now() / 400 + enemy.x/200) * 70;
                    enemy.wingFrame += 0.3;
                    if (enemy.x > enemy.endX || enemy.x < enemy.startX) enemy.vx *= -1;
                } else if (enemy.type === 'spiker') {
                    enemy.spikeAngle += 0.05;
                    // Spikes extend and retract
                    enemy.spikeExtend = Math.sin(enemy.spikeAngle) * 8;
                } else if (enemy.type === 'jumper') {
                    enemy.jumpTimer++;
                    enemy.x += enemy.vx;
                    
                    // Jump periodically
                    if (enemy.jumpTimer > 60 && enemy.onGround) {
                        enemy.vy = -10;
                        enemy.onGround = false;
                        enemy.jumpTimer = 0;
                    }
                    
                    enemy.vy += GRAVITY;
                    enemy.y += enemy.vy;
                    
                    // Ground collision for jumper
                    if (enemy.y > 510) {
                        enemy.y = 510;
                        enemy.vy = 0;
                        enemy.onGround = true;
                    }
                    
                    if (enemy.x > enemy.endX || enemy.x < enemy.startX) enemy.vx *= -1;
                }
                
                // Player-enemy collision
                if (player.invincible <= 0 && rectCollision(player, enemy)) {
                    // Check if player jumped on enemy (stomp attack)
                    if (player.vy > 0 && player.y + player.height < enemy.y + enemy.height/2) {
                        enemy.health -= 30;
                        player.vy = -9; // Bounce higher
                        createParticles(enemy.x + enemy.width/2, enemy.y, enemy.color, 12);
                        
                        if (enemy.health <= 0) {
                            enemies.splice(ei, 1);
                            game.score += 150;
                            createParticles(enemy.x + enemy.width/2, enemy.y + enemy.height/2, enemy.color, 25);
                        }
                    } else {
                        player.health -= enemy.damage / 10;
                        player.invincible = 60;
                        player.vy = -6;
                        player.vx = (player.x < enemy.x) ? -10 : 10;
                        createParticles(player.x + player.width/2, player.y + player.height/2, '#ff0000', 10);
                        
                        if (player.health <= 0) {
                            gameOver();
                        }
                    }
                }
            });
            
            // Update invincibility
            if (player.invincible > 0) player.invincible--;
            
            // Update crystals
            let crystalsLeft = 0;
            crystals.forEach((crystal, ci) => {
                if (!crystal.collected) {
                    crystalsLeft++;
                    crystal.floatY = Math.sin(Date.now() / 300 + crystal.floatOffset) * 6;
                    crystal.rotateAngle += 0.05;
                    
                    if (rectCollision(player, {x: crystal.x, y: crystal.y + crystal.floatY, width: crystal.width, height: crystal.height})) {
                        crystal.collected = true;
                        game.crystals++;
                        game.score += 100;
                        createParticles(crystal.x + 13, crystal.y + 13, '#ffd700', 18);
                    }
                }
            });
            
            // Check if all crystals collected
            if (crystalsLeft === 0) {
                portal.active = true;
                document.getElementById('message').textContent = '🌟 Portal unlocked! Reach it to complete the level!';
            }
            
            // Check portal collision
            if (portal.active && rectCollision(player, portal)) {
                levelComplete();
                return;
            }
            
            // Update particles
            for (let i = particles.length - 1; i >= 0; i--) {
                let p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += p.gravity;
                p.vx *= 0.98;
                p.life--;
                if (p.life <= 0) particles.splice(i, 1);
            }
            
            // Update UI
            document.getElementById('health-fill').style.width = `${Math.max(0, player.health)}%`;
            document.getElementById('score').textContent = game.score;
            document.getElementById('level').textContent = game.level;
            document.getElementById('crystals').textContent = game.crystals;
        }
        
        function rectCollision(a, b) {
            return a.x < b.x + b.width && a.x + a.width > b.x &&
                   a.y < b.y + b.height && a.y + a.height > b.y;
        }
        
        function drawRealisticPlayer() {
            const px = player.x;
            const py = player.y;
            const pw = player.width;
            const ph = player.height;
            
            // Animation values
            const walkBob = player.grounded ? Math.sin(player.walkFrame) * 2.5 : 0;
            const armSwing = player.grounded ? Math.sin(player.walkFrame) * 12 : 0;
            const legSwing = player.grounded ? Math.sin(player.walkFrame) * 10 : 0;
            const hairFlow = player.grounded ? Math.sin(player.walkFrame) * 3 : 0;
            
            ctx.save();
            
            // Dynamic shadow based on height
            const shadowAlpha = player.grounded ? 0.35 : Math.max(0.1, 0.35 - (player.y - (550 - ph)) / 300);
            ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`;
            ctx.beginPath();
            ctx.ellipse(px + pw/2, 555, pw/2 * (player.grounded ? 1 : 0.8), 8 * (player.grounded ? 1 : 0.7), 0, 0, Math.PI * 2);
            ctx.fill();
            
            // === LEGS ===
            const legWidth = 14;
            const legHeight = 26;
            
            // Left leg (with gradient for depth)
            let leftLegX = px + 10 + (player.grounded ? Math.sin(player.walkFrame) * 8 : 0);
            let leftLegY = py + ph - legHeight;
            
            // Left leg gradient
            let legGrad = ctx.createLinearGradient(leftLegX, leftLegY, leftLegX + legWidth, leftLegY);
            legGrad.addColorStop(0, '#1a252f');
            legGrad.addColorStop(0.5, player.pantsColor);
            legGrad.addColorStop(1, '#1a252f');
            ctx.fillStyle = legGrad;
            
            // Left leg with knee bend
            ctx.beginPath();
            ctx.moveTo(leftLegX + 2, leftLegY);
            ctx.lineTo(leftLegX + legWidth - 2, leftLegY);
            ctx.lineTo(leftLegX + legWidth, leftLegY + legHeight);
            ctx.lineTo(leftLegX, leftLegY + legHeight);
            ctx.closePath();
            ctx.fill();
            
            // Right leg
            let rightLegX = px + pw - 24 - (player.grounded ? Math.sin(player.walkFrame) * 8 : 0);
            let rightLegY = py + ph - legHeight;
            
            ctx.fillStyle = legGrad;
            ctx.beginPath();
            ctx.moveTo(rightLegX + 2, rightLegY);
            ctx.lineTo(rightLegX + legWidth - 2, rightLegY);
            ctx.lineTo(rightLegX + legWidth, rightLegY + legHeight);
            ctx.lineTo(rightLegX, rightLegY + legHeight);
            ctx.closePath();
            ctx.fill();
            
            // Shoes with detail
            ctx.fillStyle = '#1a1a1a';
            // Left shoe
            ctx.beginPath();
            ctx.roundRect(leftLegX - 3, py + ph - 8, legWidth + 6, 10, 3);
            ctx.fill();
            ctx.fillStyle = '#2c2c2c';
            ctx.fillRect(leftLegX, py + ph - 6, legWidth + 2, 3);
            
            // Right shoe
            ctx.fillStyle = '#1a1a1a';
            ctx.beginPath();
            ctx.roundRect(rightLegX - 3, py + ph - 8, legWidth + 6, 10, 3);
            ctx.fill();
            ctx.fillStyle = '#2c2c2c';
            ctx.fillRect(rightLegX, py + ph - 6, legWidth + 2, 3);
            
            // === BODY/TORSO ===
            const bodyWidth = 32;
            const bodyHeight = 32;
            const bodyX = px + (pw - bodyWidth) / 2;
            const bodyY = py + ph - legHeight - bodyHeight + walkBob;
            
            // Jacket with gradient
            let jacketGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX + bodyWidth, bodyY);
            jacketGrad.addColorStop(0, '#2980b9');
            jacketGrad.addColorStop(0.5, player.shirtColor);
            jacketGrad.addColorStop(1, '#2980b9');
            ctx.fillStyle = jacketGrad;
            ctx.fillRect(bodyX, bodyY, bodyWidth, bodyHeight);
            
            // Jacket details - zipper
            ctx.fillStyle = '#bdc3c7';
            ctx.fillRect(bodyX + bodyWidth/2 - 2, bodyY, 4, bodyHeight);
            
            // Zipper pull
            ctx.fillStyle = '#95a5a6';
            ctx.fillRect(bodyX + bodyWidth/2 - 3, bodyY + 8, 6, 8);
            
            // Jacket collar
            ctx.fillStyle = '#2980b9';
            ctx.beginPath();
            ctx.moveTo(bodyX, bodyY);
            ctx.lineTo(bodyX + bodyWidth, bodyY);
            ctx.lineTo(bodyX + bodyWidth - 6, bodyY + 10);
            ctx.lineTo(bodyX + 6, bodyY + 10);
            ctx.closePath();
            ctx.fill();
            
            // Jacket wrinkles
            ctx.strokeStyle = 'rgba(0,0,0,0.2)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(bodyX + 8, bodyY + 12);
            ctx.quadraticCurveTo(bodyX + 12, bodyY + 18, bodyX + 8, bodyY + 24);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(bodyX + bodyWidth - 8, bodyY + 12);
            ctx.quadraticCurveTo(bodyX + bodyWidth - 12, bodyY + 18, bodyX + bodyWidth - 8, bodyY + 24);
            ctx.stroke();
            
            // === ARMS ===
            const armWidth = 12;
            const armLength = 28;
            
            // Left arm with gradient
            let leftArmX = bodyX - armWidth;
            let leftArmY = bodyY + 6 + armSwing;
            
            let armGrad = ctx.createLinearGradient(leftArmX, leftArmY, leftArmX + armWidth, leftArmY);
            armGrad.addColorStop(0, '#2980b9');
            armGrad.addColorStop(0.5, player.shirtColor);
            armGrad.addColorStop(1, '#2980b9');
            ctx.fillStyle = armGrad;
            
            // Left arm with elbow
            ctx.beginPath();
            ctx.roundRect(leftArmX, leftArmY, armWidth, armLength, 6);
            ctx.fill();
            
            // Right arm
            let rightArmX = bodyX + bodyWidth;
            let rightArmY = bodyY + 6 - armSwing;
            
            ctx.fillStyle = armGrad;
            ctx.beginPath();
            ctx.roundRect(rightArmX, rightArmY, armWidth, armLength, 6);
            ctx.fill();
            
            // Hands with skin tone gradient
            let handGrad = ctx.createRadialGradient(
                leftArmX + armWidth/2, leftArmY + armLength + 6, 2,
                leftArmX + armWidth/2, leftArmY + armLength + 6, 8
            );
            handGrad.addColorStop(0, '#f5d0b5');
            handGrad.addColorStop(1, '#e0b89a');
            
            ctx.fillStyle = handGrad;
            ctx.beginPath();
            ctx.arc(leftArmX + armWidth/2, leftArmY + armLength + 6, 7, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = handGrad;
            ctx.beginPath();
            ctx.arc(rightArmX + armWidth/2, rightArmY + armLength + 6, 7, 0, Math.PI * 2);
            ctx.fill();
            
            // Fingers
            ctx.strokeStyle = '#d4a574';
            ctx.lineWidth = 1;
            for (let f = 0; f < 4; f++) {
                ctx.beginPath();
                ctx.moveTo(leftArmX + armWidth/2 - 3 + f*2, leftArmY + armLength + 10);
                ctx.lineTo(leftArmX + armWidth/2 - 3 + f*2, leftArmY + armLength + 14);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(rightArmX + armWidth/2 - 3 + f*2, rightArmY + armLength + 10);
                ctx.lineTo(rightArmX + armWidth/2 - 3 + f*2, rightArmY + armLength + 14);
                ctx.stroke();
            }
            
            // === NECK ===
            let neckGrad = ctx.createLinearGradient(bodyX + bodyWidth/2 - 6, bodyY - 10, bodyX + bodyWidth/2 + 6, bodyY - 10);
            neckGrad.addColorStop(0, '#e0b89a');
            neckGrad.addColorStop(0.5, player.skinColor);
            neckGrad.addColorStop(1, '#e0b89a');
            ctx.fillStyle = neckGrad;
            ctx.fillRect(bodyX + bodyWidth/2 - 6, bodyY - 12 + walkBob, 12, 12);
            
            // === HEAD ===
            const headWidth = 30;
            const headHeight = 36;
            const headX = px + (pw - headWidth) / 2;
            const headY = bodyY - headHeight + 4 + walkBob;
            
            // Face with realistic skin gradient
            let faceGrad = ctx.createRadialGradient(
                headX + headWidth/2, headY + headHeight/2, 5,
                headX + headWidth/2, headY + headHeight/2, headWidth/2
            );
            faceGrad.addColorStop(0, player.skinColor);
            faceGrad.addColorStop(0.7, '#e8c4a8');
            faceGrad.addColorStop(1, '#d4a574');
            
            ctx.fillStyle = faceGrad;
            ctx.beginPath();
            ctx.ellipse(headX + headWidth/2, headY + headHeight/2, headWidth/2, headHeight/2, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Face shading
            ctx.fillStyle = 'rgba(210, 165, 116, 0.3)';
            ctx.beginPath();
            ctx.ellipse(headX + headWidth/2 - 4, headY + headHeight/2 + 6, 8, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // === HAIR ===
            let hairGrad = ctx.createRadialGradient(
                headX + headWidth/2, headY + 10, 5,
                headX + headWidth/2, headY + 10, headWidth/2 + 4
            );
            hairGrad.addColorStop(0, '#6b4e3d');
            hairGrad.addColorStop(0.6, player.hairColor);
            hairGrad.addColorStop(1, '#3d2a1e');
            
            ctx.fillStyle = hairGrad;
            
            // Hair top
            ctx.beginPath();
            ctx.arc(headX + headWidth/2, headY + 12, headWidth/2 + 3, Math.PI, Math.PI * 2);
            ctx.fill();
            
            // Hair sides with flow
            ctx.beginPath();
            ctx.moveTo(headX + 2, headY + 8);
            ctx.quadraticCurveTo(headX - 4, headY + 20 + hairFlow, headX + 4, headY + 28);
            ctx.lineTo(headX + 8, headY + 24);
            ctx.quadraticCurveTo(headX + 6, headY + 16, headX + 8, headY + 8);
            ctx.fill();
            
            ctx.beginPath();
            ctx.moveTo(headX + headWidth - 2, headY + 8);
            ctx.quadraticCurveTo(headX + headWidth + 4, headY + 20 - hairFlow, headX + headWidth - 4, headY + 28);
            ctx.lineTo(headX + headWidth - 8, headY + 24);
            ctx.quadraticCurveTo(headX + headWidth - 6, headY + 16, headX + headWidth - 8, headY + 8);
            ctx.fill();
            
            // Hair bangs
            for (let i = 0; i < 5; i++) {
                ctx.beginPath();
                ctx.moveTo(headX + 4 + i*5, headY + 8);
                ctx.quadraticCurveTo(headX + 6 + i*5, headY + 16 + Math.sin(i)*3, headX + 4 + i*5, headY + 20);
                ctx.lineTo(headX + 2 + i*5, headY + 14);
                ctx.fill();
            }
            
            // === EYES ===
            const eyeY = headY + 18;
            const eyeOffset = player.facing === 'right' ? 4 : -4;
            const blinkAmount = Math.sin(Date.now() / 2000) > 0.97 ? 0.3 : 1;
            
            // Eye whites with gradient
            let eyeGrad = ctx.createRadialGradient(
                headX + 8 + eyeOffset, eyeY, 1,
                headX + 8 + eyeOffset, eyeY, 6
            );
            eyeGrad.addColorStop(0, '#fff');
            eyeGrad.addColorStop(1, '#f0f0f0');
            
            ctx.fillStyle = eyeGrad;
            ctx.beginPath();
            ctx.ellipse(headX + 8 + eyeOffset, eyeY, 6 * blinkAmount, 7 * blinkAmount, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = eyeGrad;
            ctx.beginPath();
            ctx.ellipse(headX + 22 + eyeOffset, eyeY, 6 * blinkAmount, 7 * blinkAmount, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Iris with gradient
            let irisGrad = ctx.createRadialGradient(
                headX + 8 + eyeOffset, eyeY, 1,
                headX + 8 + eyeOffset, eyeY, 4
            );
            irisGrad.addColorStop(0, '#3498db');
            irisGrad.addColorStop(0.7, '#2980b9');
            irisGrad.addColorStop(1, '#1a5276');
            
            ctx.fillStyle = irisGrad;
            ctx.beginPath();
            ctx.arc(headX + 9 + eyeOffset, eyeY, 4 * blinkAmount, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = irisGrad;
            ctx.beginPath();
            ctx.arc(headX + 23 + eyeOffset, eyeY, 4 * blinkAmount, 0, Math.PI * 2);
            ctx.fill();
            
            // Pupils
            ctx.fillStyle = '#1a1a1a';
            ctx.beginPath();
            ctx.arc(headX + 10 + eyeOffset, eyeY, 2 * blinkAmount, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(headX + 24 + eyeOffset, eyeY, 2 * blinkAmount, 0, Math.PI * 2);
            ctx.fill();
            
            // Eye shine
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.beginPath();
            ctx.arc(headX + 11 + eyeOffset, eyeY - 1, 1.5 * blinkAmount, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(headX + 25 + eyeOffset, eyeY - 1, 1.5 * blinkAmount, 0, Math.PI * 2);
            ctx.fill();
            
            // Eyebrows
            ctx.strokeStyle = player.hairColor;
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(headX + 2 + eyeOffset, eyeY - 9);
            ctx.quadraticCurveTo(headX + 8 + eyeOffset, eyeY - 7, headX + 14 + eyeOffset, eyeY - 8);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(headX + 16 + eyeOffset, eyeY - 8);
            ctx.quadraticCurveTo(headX + 22 + eyeOffset, eyeY - 7, headX + 28 + eyeOffset, eyeY - 9);
            ctx.stroke();
            
            // === NOSE ===
            let noseGrad = ctx.createLinearGradient(headX + 10 + eyeOffset, eyeY + 8, headX + 18 + eyeOffset, eyeY + 8);
            noseGrad.addColorStop(0, '#d4a574');
            noseGrad.addColorStop(0.5, '#e8c4a8');
            noseGrad.addColorStop(1, '#c4956a');
            ctx.fillStyle = noseGrad;
            
            ctx.beginPath();
            ctx.moveTo(headX + 13 + eyeOffset, eyeY + 6);
            ctx.quadraticCurveTo(headX + 16 + eyeOffset, eyeY + 12, headX + 13 + eyeOffset, eyeY + 16);
            ctx.quadraticCurveTo(headX + 11 + eyeOffset, eyeY + 14, headX + 11 + eyeOffset, eyeY + 10);
            ctx.closePath();
            ctx.fill();
            
            // Nostrils
            ctx.fillStyle = 'rgba(180, 140, 100, 0.4)';
            ctx.beginPath();
            ctx.arc(headX + 12 + eyeOffset, eyeY + 15, 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(headX + 15 + eyeOffset, eyeY + 15, 1.5, 0, Math.PI * 2);
            ctx.fill();
            
            // === MOUTH ===
            ctx.strokeStyle = '#c48564';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            
            if (player.grounded && Math.abs(player.vx) > 0.5) {
                // Smiling when running
                ctx.beginPath();
                ctx.arc(headX + 15 + eyeOffset, eyeY + 24, 6, 0.15 * Math.PI, 0.85 * Math.PI);
                ctx.stroke();
                
                // Dimple
                ctx.fillStyle = 'rgba(196, 133, 100, 0.3)';
                ctx.beginPath();
                ctx.arc(headX + 10 + eyeOffset, eyeY + 26, 2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Neutral mouth
                ctx.beginPath();
                ctx.moveTo(headX + 9 + eyeOffset, eyeY + 26);
                ctx.quadraticCurveTo(headX + 15 + eyeOffset, eyeY + 28, headX + 21 + eyeOffset, eyeY + 26);
                ctx.stroke();
            }
            
            // Lips
            ctx.strokeStyle = '#d49574';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(headX + 9 + eyeOffset, eyeY + 24);
            ctx.quadraticCurveTo(headX + 15 + eyeOffset, eyeY + 26, headX + 21 + eyeOffset, eyeY + 24);
            ctx.stroke();
            
            // === EARS ===
            let earGrad = ctx.createRadialGradient(
                headX - 2, headY + 20, 2,
                headX - 2, headY + 20, 5
            );
            earGrad.addColorStop(0, '#e8c4a8');
            earGrad.addColorStop(1, '#d4a574');
            
            ctx.fillStyle = earGrad;
            ctx.beginPath();
            ctx.ellipse(headX - 3, headY + 20, 5, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = earGrad;
            ctx.beginPath();
            ctx.ellipse(headX + headWidth + 3, headY + 20, 5, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Ear detail
            ctx.strokeStyle = '#c4956a';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(headX - 3, headY + 20, 3, 0.5 * Math.PI, 1.5 * Math.PI);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(headX + headWidth + 3, headY + 20, 3, -0.5 * Math.PI, 0.5 * Math.PI);
            ctx.stroke();
            
            // === SCARF ===
            ctx.fillStyle = '#e74c3c';
            ctx.fillRect(bodyX - 2, bodyY - 6 + walkBob, bodyWidth + 4, 10);
            
            // Scarf flowing ends
            ctx.beginPath();
            ctx.moveTo(bodyX + bodyWidth/2 - 6, bodyY + 4 + walkBob);
            ctx.quadraticCurveTo(
                bodyX + bodyWidth/2 + 15 + armSwing * 0.5, 
                bodyY + 20 + walkBob, 
                bodyX + bodyWidth/2 + 12 + armSwing * 0.5, 
                bodyY + 35 + walkBob
            );
            ctx.lineTo(bodyX + bodyWidth/2 + 6 + armSwing * 0.5, bodyY + 33 + walkBob);
            ctx.quadraticCurveTo(
                bodyX + bodyWidth/2 + 8 + armSwing * 0.5, 
                bodyY + 18 + walkBob, 
                bodyX + bodyWidth/2 - 6, 
                bodyY + 4 + walkBob
            );
            ctx.fill();
            
            // Scarf folds
            ctx.strokeStyle = 'rgba(0,0,0,0.15)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(bodyX + 8, bodyY);
            ctx.quadraticCurveTo(bodyX + 12, bodyY + 5, bodyX + 8, bodyY + 10);
            ctx.stroke();
            
            ctx.restore();
        }
        
        function drawWalkerEnemy(enemy) {
            const ex = enemy.x;
            const ey = enemy.y;
            const ew = enemy.width;
            const eh = enemy.height;
            
            // Body with gradient
            let bodyGrad = ctx.createRadialGradient(ex + ew/2, ey + eh/2, 5, ex + ew/2, ey + eh/2, ew/2);
            bodyGrad.addColorStop(0, enemy.color);
            bodyGrad.addColorStop(1, enemy.secondaryColor);
            ctx.fillStyle = bodyGrad;
            
            // Slime body shape
            ctx.beginPath();
            ctx.arc(ex + ew/2, ey + eh/2, ew/2, 0, Math.PI, true);
            ctx.quadraticCurveTo(ex + ew/2, ey + eh, ex + ew, ey + eh/2);
            ctx.quadraticCurveTo(ex + ew/2, ey + eh + Math.sin(enemy.animFrame) * 5, ex, ey + eh/2);
            ctx.closePath();
            ctx.fill();
            
            // Shine
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.beginPath();
            ctx.arc(ex + ew/2 - 8, ey + eh/2 - 8, 8, 0, Math.PI * 2);
            ctx.fill();
            
            // Eyes
            let eyeDir = enemy.vx > 0 ? 1 : -1;
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.ellipse(ex + 14 + eyeDir*5, ey + 18, 8, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(ex + ew - 14 + eyeDir*5, ey + 18, 8, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Pupils
            ctx.fillStyle = '#1a1a1a';
            ctx.beginPath();
            ctx.arc(ex + 16 + eyeDir*6, ey + 18, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + ew - 12 + eyeDir*6, ey + 18, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // Angry eyebrows
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(ex + 6 + eyeDir*4, ey + 8);
            ctx.lineTo(ex + 20 + eyeDir*6, ey + 14);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(ex + ew - 6 + eyeDir*4, ey + 8);
            ctx.lineTo(ex + ew - 20 + eyeDir*6, ey + 14);
            ctx.stroke();
        }
        
        function drawFlyerEnemy(enemy) {
            const ex = enemy.x;
            const ey = enemy.y;
            const ew = enemy.width;
            
            // Body
            let bodyGrad = ctx.createRadialGradient(ex + ew/2, ey + ew/2, 3, ex + ew/2, ey + ew/2, ew/2);
            bodyGrad.addColorStop(0, enemy.color);
            bodyGrad.addColorStop(1, enemy.secondaryColor);
            ctx.fillStyle = bodyGrad;
            ctx.beginPath();
            ctx.arc(ex + ew/2, ey + ew/2, ew/2 - 5, 0, Math.PI * 2);
            ctx.fill();
            
            // Wings with flap animation
            let wingAngle = Math.sin(enemy.wingFrame) * 0.5;
            ctx.fillStyle = enemy.secondaryColor;
            
            // Left wing
            ctx.save();
            ctx.translate(ex + 12, ey + 20);
            ctx.rotate(wingAngle);
            ctx.beginPath();
            ctx.ellipse(-15, -8, 22, 10, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            
            // Right wing
            ctx.save();
            ctx.translate(ex + ew - 12, ey + 20);
            ctx.rotate(-wingAngle);
            ctx.beginPath();
            ctx.ellipse(15, -8, 22, 10, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            
            // Glowing eyes
            ctx.fillStyle = '#ffeb3b';
            ctx.shadowColor = '#ffeb3b';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(ex + 14, ey + 16, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + ew - 14, ey + 16, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            
            // Pupils
            ctx.fillStyle = '#1a1a1a';
            ctx.beginPath();
            ctx.arc(ex + 15, ey + 16, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + ew - 13, ey + 16, 2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        function drawSpikerEnemy(enemy) {
            const ex = enemy.x;
            const ey = enemy.y;
            const ew = enemy.width;
            const spikeExtend = enemy.spikeExtend || 0;
            
            // Body
            let bodyGrad = ctx.createRadialGradient(ex + ew/2, ey + ew/2, 5, ex + ew/2, ey + ew/2, ew/2);
            bodyGrad.addColorStop(0, enemy.color);
            bodyGrad.addColorStop(1, enemy.secondaryColor);
            ctx.fillStyle = bodyGrad;
            ctx.beginPath();
            ctx.arc(ex + ew/2, ey + ew/2, ew/2 - 3, 0, Math.PI * 2);
            ctx.fill();
            
            // Spikes
            ctx.fillStyle = '#bdc3c7';
            const spikeCount = 8;
            for (let i = 0; i < spikeCount; i++) {
                let angle = (i / spikeCount) * Math.PI * 2 + enemy.spikeAngle;
                let sx = ex + ew/2 + Math.cos(angle) * (ew/2 + spikeExtend);
                let sy = ey + ew/2 + Math.sin(angle) * (ew/2 + spikeExtend);
                
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(ex + ew/2 + Math.cos(angle) * (ew/2 + spikeExtend + 12), ey + ew/2 + Math.sin(angle) * (ew/2 + spikeExtend + 12));
                ctx.lineTo(ex + ew/2 + Math.cos(angle + 0.3) * (ew/2 + spikeExtend), ey + ew/2 + Math.sin(angle + 0.3) * (ew/2 + spikeExtend));
                ctx.closePath();
                ctx.fill();
            }
            
            // Angry eyes
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.ellipse(ex + 18, ey + 20, 7, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(ex + ew - 18, ey + 20, 7, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.arc(ex + 20, ey + 20, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + ew - 16, ey + 20, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        function drawJumperEnemy(enemy) {
            const ex = enemy.x;
            const ey = enemy.y;
            const ew = enemy.width;
            const eh = enemy.height;
            
            // Squash and stretch based on jump
            let stretchY = enemy.onGround ? 0 : -8;
            let stretchX = enemy.onGround ? 0 : 4;
            
            // Body with gradient
            let bodyGrad = ctx.createRadialGradient(ex + ew/2, ey + eh/2, 5, ex + ew/2, ey + eh/2, ew/2);
            bodyGrad.addColorStop(0, enemy.color);
            bodyGrad.addColorStop(1, enemy.secondaryColor);
            ctx.fillStyle = bodyGrad;
            
            // Frog-like body
            ctx.beginPath();
            ctx.ellipse(ex + ew/2, ey + eh/2 + stretchY/2, ew/2 - stretchX, eh/2 - stretchY, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Legs
            ctx.fillStyle = enemy.secondaryColor;
            // Back legs
            ctx.beginPath();
            ctx.ellipse(ex + 10, ey + eh - 8, 10, 6, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(ex + ew - 10, ey + eh - 8, 10, 6, 0.3, 0, Math.PI * 2);
            ctx.fill();
            
            // Big eyes on top
            ctx.fillStyle = '#2ecc71';
            ctx.beginPath();
            ctx.arc(ex + 14, ey + 12 + stretchY, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + ew - 14, ey + 12 + stretchY, 9, 0, Math.PI * 2);
            ctx.fill();
            
            // Pupils
            ctx.fillStyle = '#1a1a1a';
            ctx.beginPath();
            ctx.arc(ex + 16, ey + 10 + stretchY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + ew - 12, ey + 10 + stretchY, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // Smile
            ctx.strokeStyle = '#1e8449';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ex + ew/2, ey + 22 + stretchY, 10, 0.2 * Math.PI, 0.8 * Math.PI);
            ctx.stroke();
        }
        
        function draw() {
            // Clear with camera offset
            ctx.fillStyle = '#0f0f23';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            ctx.save();
            ctx.translate(-game.cameraX, 0);
            
            // Draw background decorations (stars)
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            for (let i = 0; i < 100; i++) {
                let sx = (i * 37) % levelWidth;
                let sy = (i * 23) % canvas.height;
                ctx.fillRect(sx, sy, 2, 2);
            }
            
            // Draw platforms
            platforms.forEach(plat => {
                if (plat.type === 'ground') {
                    ctx.fillStyle = '#2d4a3e';
                    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
                    // Grass top
                    ctx.fillStyle = '#4ecca3';
                    ctx.fillRect(plat.x, plat.y, plat.width, 8);
                    
                    // Grass blades
                    ctx.strokeStyle = '#45b393';
                    ctx.lineWidth = 2;
                    for (let gx = plat.x; gx < plat.x + plat.width; gx += 8) {
                        ctx.beginPath();
                        ctx.moveTo(gx, plat.y);
                        ctx.lineTo(gx + 2, plat.y - 5);
                        ctx.stroke();
                    }
                } else {
                    // Floating platform
                    ctx.fillStyle = '#3d5a80';
                    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
                    ctx.fillStyle = '#98c1d9';
                    ctx.fillRect(plat.x, plat.y, plat.width, 4);
                    
                    // Platform glow
                    ctx.shadowColor = '#4ecca3';
                    ctx.shadowBlur = 10;
                    ctx.fillRect(plat.x + 2, plat.y + 2, plat.width - 4, plat.height - 4);
                    ctx.shadowBlur = 0;
                }
            });
            
            // Draw portal
            if (portal.active) {
                ctx.fillStyle = '#9b59b6';
                ctx.fillRect(portal.x, portal.y, portal.width, portal.height);
                
                // Portal swirl effect
                ctx.fillStyle = '#8e44ad';
                let swirl = Math.sin(Date.now() / 200) * 10;
                ctx.fillRect(portal.x + 10 + swirl/2, portal.y + 10, portal.width - 20 - swirl, portal.height - 20);
                
                // Portal glow
                ctx.shadowColor = '#9b59b6';
                ctx.shadowBlur = 30;
                ctx.fillRect(portal.x + 15, portal.y + 15, portal.width - 30, portal.height - 30);
                ctx.shadowBlur = 0;
            } else {
                // Locked portal
                ctx.fillStyle = '#444';
                ctx.fillRect(portal.x, portal.y, portal.width, portal.height);
                ctx.fillStyle = '#e94560';
                ctx.font = '24px Arial';
                ctx.fillText('🔒', portal.x + 10, portal.y + 45);
            }
            
            // Draw crystals
            crystals.forEach(crystal => {
                if (!crystal.collected) {
                    let cy = crystal.y + crystal.floatY;
                    
                    // Crystal glow
                    ctx.shadowColor = crystal.color;
                    ctx.shadowBlur = 20;
                    
                    // Rotating crystal
                    ctx.save();
                    ctx.translate(crystal.x + 13, cy + 13);
                    ctx.rotate(crystal.rotateAngle);
                    
                    ctx.fillStyle = crystal.color;
                    ctx.beginPath();
                    ctx.moveTo(0, -13);
                    ctx.lineTo(10, -5);
                    ctx.lineTo(13, 0);
                    ctx.lineTo(10, 5);
                    ctx.lineTo(0, 13);
                    ctx.lineTo(-10, 5);
                    ctx.lineTo(-13, 0);
                    ctx.lineTo(-10, -5);
                    ctx.closePath();
                    ctx.fill();
                    
                    // Crystal facets
                    ctx.fillStyle = '#fff9c4';
                    ctx.beginPath();
                    ctx.moveTo(0, -10);
                    ctx.lineTo(5, -3);
                    ctx.lineTo(0, 0);
                    ctx.lineTo(-5, -3);
                    ctx.closePath();
                    ctx.fill();
                    
                    ctx.restore();
                    ctx.shadowBlur = 0;
                }
            });
            
            // Draw enemies
            enemies.forEach(enemy => {
                if (enemy.type === 'walker') {
                    drawWalkerEnemy(enemy);
                } else if (enemy.type === 'flyer') {
                    drawFlyerEnemy(enemy);
                } else if (enemy.type === 'spiker') {
                    drawSpikerEnemy(enemy);
                } else if (enemy.type === 'jumper') {
                    drawJumperEnemy(enemy);
                }
            });
            
            // Draw realistic player
            drawRealisticPlayer();
            
            // Draw particles
            particles.forEach(p => {
                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.life / 40;
                ctx.fillRect(p.x, p.y, p.size, p.size);
            });
            ctx.globalAlpha = 1;
            
            ctx.restore();
        }
        
        function gameOver() {
            game.running = false;
            document.getElementById('game-over').style.display = 'flex';
            document.getElementById('final-score').textContent = game.score;
        }
        
        function levelComplete() {
            game.running = false;
            document.getElementById('level-complete').style.display = 'flex';
            document.getElementById('next-level').textContent = game.level + 1;
            
            setTimeout(() => {
                game.level++;
                game.crystals = 0;
                player.health = Math.min(player.maxHealth, player.health + 25);
                player.x = 100;
                player.y = 400;
                player.vx = 0;
                player.vy = 0;
                game.cameraX = 0;
                game.running = true;
                document.getElementById('level-complete').style.display = 'none';
                document.getElementById('message').textContent = `Level ${game.level}! Collect 5 crystals to unlock the portal!`;
                generateLevel(game.level);
            }, 2000);
        }
        
        function restartGame() {
            game = { running: true, score: 0, level: 1, crystals: 0, crystalsNeeded: 5, cameraX: 0 };
            player = {
                x: 100, y: 400, width: 44, height: 78,
                vx: 0, vy: 0, speed: 7, jumpPower: -15,
                health: 100, maxHealth: 100, grounded: false,
                invincible: 0, facing: 'right', walkFrame: 0,
                skinColor: '#f5d0b5', hairColor: '#4a3728',
                shirtColor: '#3498db', pantsColor: '#2c3e50'
            };
            particles = [];
            document.getElementById('game-over').style.display = 'none';
            generateLevel(1);
        }
        
        // Initialize
        generateLevel(1);
        
        // Game loop
        function gameLoop() {
            update();
            draw();
            requestAnimationFrame(gameLoop);
        }
        
        gameLoop();
