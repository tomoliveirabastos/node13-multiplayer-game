let class_players = require('./Players/player');
let Food = require('./Players/food');
let class_map = require('./Map/map');
let Enemy = require('./Players/enemy');

const express = require('express');
const path = require('path');
const app = express();
const server = require('http').createServer(app);
const io = require('socket.io')(server);
const PORT = process.env.PORT || 3000;

app.get("/teste_app", (req, res) => {
    res.json({ "teste": PORT });
});

app.use(express.static(path.join(__dirname, 'public')));
app.set('views', path.join(__dirname, 'public'));
app.engine('html', require('ejs').renderFile);
app.set('view engine', 'html');
app.use('/', (req, res) => { res.render('index.html'); });

let enemies = [];
let foods = [];
let food_count = 10;
let boss_fights = {};
let boss_mechanics = ['chase', 'summon', 'fireball', 'run'];
const player_characters = ['img', 'img01', 'hero_img'];
let player_spawn = {
    x: class_map.size * Math.floor(class_map.width / 2),
    y: class_map.size,
    size: 20,
};

let get_world_players = () => Object.keys(class_players.all_players).reduce((players, id) => {
    if (!boss_fights[id]) {
        players[id] = class_players.all_players[id];
    }
    return players;
}, {});

let overlaps = (x, y, size, entity) =>
    x < entity.x + entity.size &&
    x + size > entity.x &&
    y < entity.y + entity.size &&
    y + size > entity.y;

let overlaps_tiles = (x, y, size, tiles, tileSize) =>
    tiles.some(tile => overlaps(x, y, size, { x: tile.x, y: tile.y, size: tileSize }));

let set_food_position = (food, centerY) => {
    let centerRow = Math.floor(centerY / class_map.size);
    let positions = class_map.get_no_tile(
        centerRow - class_map.chunkRows,
        centerRow + class_map.chunkRows
    );
    let occupied = [
        player_spawn,
        ...Object.values(get_world_players()),
        ...enemies,
        ...foods.filter(otherFood => otherFood !== food),
    ];
    let availablePositions = positions.filter(position =>
        !(position.x === food.x && position.y === food.y) &&
        !occupied.some(entity => overlaps(position.x, position.y, food.size, entity))
    );

    if (availablePositions.length === 0) {
        throw new Error('Cannot place food: no unoccupied floor tile is available.');
    }

    let position = availablePositions[Math.floor(Math.random() * availablePositions.length)];
    food.x = position.x;
    food.y = position.y;
}

for (let id = 0; id < food_count; id++) {
    let food = new Food(id);
    set_food_position(food, player_spawn.y);
    foods.push(food);
}

let check_collide_foods = () => {
    for (let player of Object.values(get_world_players())) {
        for (let food of foods) {
            if (overlaps(player.x, player.y, player.size, food)) {
                player.score += 1;
                set_food_position(food, player.y);
                io.to(player.id).emit('my_score', player.score);
                io.to(player.id).emit('beep');
                io.emit('foods', foods);
                io.emit('other_players', get_world_players());
                if (player.score >= 1) {
                    enter_boss_fight(player);
                }
                break;
            }
        }
    }
}

let check_collide_enemy = () => {
    for (let player of Object.values(get_world_players())) {
        for (let enemy of enemies) {
            let distX = (player.x + player.size / 2) - (enemy.x + enemy.size / 2);
            let distY = (player.y + player.size / 2) - (enemy.y + enemy.size / 2);
            let c_size = (player.size + enemy.size) / 2;
            if (Math.abs(distX) < c_size && Math.abs(distY) < c_size) {
                player.score = 0;
                enemy.respawn(class_map, class_players.all_players, enemies, player);
                io.to(player.id).emit('player', player);
                break;
            }
        }
    }
}

let enter_boss_run = player => {
    const course = class_map.get_boss_run_course();
    player.x = class_map.size * Math.floor(course.width / 2);
    player.y = course.playerStartY;
    player.position = 1;

    const fight = {
        mechanic: 'run',
        course,
        runEnemies: course.enemies,
        scrollY: player.y - course.anchorY,
        fireballs: [],
        runSpeed: 0.45,
        lastAttackAt: 0,
        status: 'fighting',
    };
    boss_fights[player.id] = fight;

    io.to(player.id).emit('boss_run_start', {
        player: {
            x: player.x,
            y: player.y,
            size: player.size,
            score: player.score,
            position: player.position,
        },
        map: course,
        enemies: fight.runEnemies,
        finishY: course.finishY,
        scrollY: fight.scrollY,
    });
    io.emit('other_players', get_world_players());
}

let enter_boss_fight = player => {
    // const mechanic = boss_mechanics[Math.floor(Math.random() * boss_mechanics.length)];
    const mechanic = 'run'
    if (mechanic === 'run') {
        enter_boss_run(player);
        return;
    }

    const arena = class_map.get_boss_arena();
    const bossSize = 64;

    player.x = (arena.width * arena.size - player.size) / 2;
    player.y = (arena.height - 2) * arena.size;
    player.position = 1;

    boss_fights[player.id] = {
        boss: {
            x: (arena.width * arena.size - bossSize) / 2,
            y: arena.size * 2,
            size: bossSize,
            hp: 30,
            maxHp: 30,
            speed: 0.45,
        },
        mechanic,
        lives: 1,
        maxLives: 1,
        fireballs: [],
        enemyFireballs: [],
        minions: [],
        lastAttackAt: 0,
        lastEnemyAttackAt: Date.now(),
        lastMinionSpawnAt: Date.now(),
        status: 'fighting',
    };

    const fight = boss_fights[player.id];
    if (mechanic === 'summon') {
        spawn_boss_minion(fight, player, arena);
    }

    io.to(player.id).emit('boss_start', {
        player: {
            x: player.x,
            y: player.y,
            size: player.size,
            score: player.score,
            position: player.position,
        },
        map: arena,
        boss: fight.boss,
        mechanic: fight.mechanic,
        lives: fight.lives,
        fireballs: fight.fireballs,
        enemyFireballs: fight.enemyFireballs,
        minions: fight.minions,
    });
    io.emit('other_players', get_world_players());
}

let spawn_boss_minion = (fight, player, arena) => {
    let availablePositions = [];

    for (let row = 1; row < arena.height - 1; row++) {
        for (let column = 1; column < arena.width - 1; column++) {
            let position = {
                x: column * arena.size,
                y: row * arena.size,
                size: 20,
            };
            if (overlaps(position.x, position.y, position.size, player) ||
                overlaps(position.x, position.y, position.size, fight.boss) ||
                fight.minions.some(minion => overlaps(position.x, position.y, position.size, minion))) {
                continue;
            }
            availablePositions.push(position);
        }
    }

    if (availablePositions.length === 0) {
        throw new Error('Cannot spawn boss minion: no unoccupied arena tile is available.');
    }

    let position = availablePositions[Math.floor(Math.random() * availablePositions.length)];
    let minion = new Enemy(position.x, position.y);
    minion.speed = fight.boss.speed + 0.15;
    fight.minions.push(minion);
}

let spawn_enemy_near_player = player => {
    let enemy = new Enemy(player.x, player.y);
    enemy.ownerId = player.id;
    enemy.respawn(class_map, class_players.all_players, enemies, player);
    return enemy;
}

let reconcile_enemies = () => {
    let activePlayers = get_world_players();
    let players = Object.values(activePlayers);
    let maxDistance = class_map.size * class_map.chunkRows;

    enemies = enemies.filter(enemy => {
        let owner = activePlayers[enemy.ownerId];
        if (!owner) {
            return false;
        }

        let distance = Math.hypot(
            enemy.x + enemy.size / 2 - (owner.x + owner.size / 2),
            enemy.y + enemy.size / 2 - (owner.y + owner.size / 2)
        );
        return distance <= maxDistance;
    });

    for (let player of players) {
        let ownedEnemies = enemies.filter(enemy => enemy.ownerId === player.id).length;
        while (ownedEnemies < 2) {
            enemies.push(spawn_enemy_near_player(player));
            ownedEnemies++;
        }
    }
}

let attack_boss = playerId => {
    const player = class_players.all_players[playerId];
    const fight = boss_fights[playerId];
    if (!player || !fight || fight.status !== 'fighting') {
        return;
    }

    const now = Date.now();
    if (now - fight.lastAttackAt < 400) {
        return;
    }
    fight.lastAttackAt = now;

    const directions = [
        { x: 0, y: 1 },
        { x: 0, y: -1 },
        { x: -1, y: 0 },
        { x: 1, y: 0 },
    ];
    const direction = directions[player.position] || directions[0];
    const fireballSize = 16;
    fight.fireballs.push({
        x: player.x + player.size / 2 - fireballSize / 2,
        y: player.y + player.size / 2 - fireballSize / 2,
        size: fireballSize,
        vx: direction.x * 8,
        vy: direction.y * 8,
    });
}

let return_to_world = (player, score = 0) => {
    delete boss_fights[player.id];
    player.x = player_spawn.x;
    player.y = player_spawn.y;
    player.score = score;
    player.position = 0;
    const worldMap = {
        size: class_map.size,
        width: class_map.width,
        chunkRows: class_map.chunkRows,
    };

    io.to(player.id).emit('normal_stage', {
        player: {
            x: player.x,
            y: player.y,
            size: player.size,
            score: player.score,
            position: player.position,
        },
        map: worldMap,
    });
    io.emit('other_players', get_world_players());
}

let update_boss_run = (playerId, player, fight) => {
    const course = fight.course;
    fight.scrollY = Math.max(0, fight.scrollY - fight.runSpeed);

    if (player.y >= fight.scrollY + course.viewportHeight) {
        return_to_world(player);
        return;
    }

    const activeFireballs = [];
    for (let fireball of fight.fireballs) {
        fireball.x += fireball.vx;
        fireball.y += fireball.vy;
        if (fireball.x < course.size || fireball.y < course.finishY ||
            fireball.x + fireball.size > course.width * course.size - course.size ||
            fireball.y + fireball.size > course.height * course.size - course.size ||
            overlaps_tiles(fireball.x, fireball.y, fireball.size, course.tile, course.size)) {
            continue;
        }

        const enemyIndex = fight.runEnemies.findIndex(enemy =>
            overlaps(fireball.x, fireball.y, fireball.size, enemy));
        if (enemyIndex !== -1) {
            fight.runEnemies.splice(enemyIndex, 1);
        } else {
            activeFireballs.push(fireball);
        }
    }
    fight.fireballs = activeFireballs;

    if (fight.runEnemies.some(enemy =>
        overlaps(player.x, player.y, player.size, enemy))) {
        return_to_world(player);
        return;
    }

    if (player.y <= course.finishY) {
        return_to_world(player, player.score + 10);
        return;
    }

    io.to(playerId).emit('boss_run_state', {
        player: {
            x: player.x,
            y: player.y,
            position: player.position,
        },
        enemies: fight.runEnemies,
        fireballs: fight.fireballs,
        finishY: course.finishY,
        scrollY: fight.scrollY,
    });
}

let update_boss_fights = () => {
    for (let [playerId, fight] of Object.entries(boss_fights)) {
        const player = class_players.all_players[playerId];
        if (!player || fight.status !== 'fighting') {
            continue;
        }

        if (fight.mechanic === 'run') {
            update_boss_run(playerId, player, fight);
            continue;
        }

        const boss = fight.boss;
        const distanceX = player.x + player.size / 2 - (boss.x + boss.size / 2);
        const distanceY = player.y + player.size / 2 - (boss.y + boss.size / 2);
        const distance = Math.hypot(distanceX, distanceY);
        if (distance > 0) {
            boss.x += distanceX / distance * boss.speed;
            boss.y += distanceY / distance * boss.speed;
        }

        const arenaWidth = class_map.width * class_map.size;
        const arenaHeight = 11 * class_map.size;
        boss.x = Math.max(class_map.size, Math.min(boss.x, arenaWidth - class_map.size - boss.size));
        boss.y = Math.max(class_map.size, Math.min(boss.y, arenaHeight - class_map.size - boss.size));

        const now = Date.now();
        if (fight.mechanic === 'summon' &&
            fight.minions.length < 2 &&
            now - fight.lastMinionSpawnAt >= 8000) {
            spawn_boss_minion(fight, player, {
                width: class_map.width,
                height: 11,
                size: class_map.size,
            });
            fight.lastMinionSpawnAt = now;
        }

        if (fight.mechanic === 'fireball' && now - fight.lastEnemyAttackAt >= 1800) {
            const fireballSize = 16;
            const directionX = player.x + player.size / 2 - (boss.x + boss.size / 2);
            const directionY = player.y + player.size / 2 - (boss.y + boss.size / 2);
            const directionLength = Math.hypot(directionX, directionY);
            if (directionLength > 0) {
                fight.enemyFireballs.push({
                    x: boss.x + boss.size / 2 - fireballSize / 2,
                    y: boss.y + boss.size / 2 - fireballSize / 2,
                    size: fireballSize,
                    vx: directionX / directionLength * 4.5,
                    vy: directionY / directionLength * 4.5,
                });
            }
            fight.lastEnemyAttackAt = now;
        }

        for (let minion of fight.minions) {
            const directionX = player.x + player.size / 2 - (minion.x + minion.size / 2);
            const directionY = player.y + player.size / 2 - (minion.y + minion.size / 2);
            const directionLength = Math.hypot(directionX, directionY);
            if (directionLength > 0) {
                minion.x += directionX / directionLength * minion.speed;
                minion.y += directionY / directionLength * minion.speed;
            }
            minion.x = Math.max(class_map.size, Math.min(minion.x, arenaWidth - class_map.size - minion.size));
            minion.y = Math.max(class_map.size, Math.min(minion.y, arenaHeight - class_map.size - minion.size));
        }

        if (overlaps(player.x, player.y, player.size, boss)) {
            return_to_world(player);
            continue;
        }

        if (fight.minions.some(minion => overlaps(player.x, player.y, player.size, minion))) {
            return_to_world(player);
            continue;
        }

        const activeEnemyFireballs = [];
        let playerHitByFireball = false;
        for (let fireball of fight.enemyFireballs) {
            fireball.x += fireball.vx;
            fireball.y += fireball.vy;
            if (fireball.x < class_map.size || fireball.y < class_map.size ||
                fireball.x + fireball.size > arenaWidth - class_map.size ||
                fireball.y + fireball.size > arenaHeight - class_map.size) {
                continue;
            }
            if (overlaps(player.x, player.y, player.size, fireball)) {
                playerHitByFireball = true;
                break;
            }
            activeEnemyFireballs.push(fireball);
        }
        fight.enemyFireballs = activeEnemyFireballs;
        if (playerHitByFireball) {
            return_to_world(player);
            continue;
        }

        const activeFireballs = [];
        for (let fireball of fight.fireballs) {
            fireball.x += fireball.vx;
            fireball.y += fireball.vy;
            if (fireball.x < class_map.size || fireball.y < class_map.size ||
                fireball.x + fireball.size > arenaWidth - class_map.size ||
                fireball.y + fireball.size > arenaHeight - class_map.size) {
                continue;
            }
            const minionIndex = fight.mechanic === 'summon'
                ? fight.minions.findIndex(minion =>
                    overlaps(fireball.x, fireball.y, fireball.size, minion))
                : -1;
            if (minionIndex !== -1) {
                fight.minions.splice(minionIndex, 1);
            } else if (overlaps(fireball.x, fireball.y, fireball.size, boss)) {
                boss.hp--;
                if (boss.hp <= 0) {
                    boss.hp = 0;
                    fight.status = 'won';
                    fight.fireballs = [];
                    io.to(playerId).emit('boss_victory', {
                        boss,
                        lives: fight.lives,
                    });
                    return_to_world(player, player.score + 10);
                    break;
                }
            } else {
                activeFireballs.push(fireball);
            }
        }
        fight.fireballs = activeFireballs;
        if (fight.status === 'fighting') {
            io.to(playerId).emit('boss_state', {
                boss,
                mechanic: fight.mechanic,
                lives: fight.lives,
                fireballs: fight.fireballs,
                enemyFireballs: fight.enemyFireballs,
                minions: fight.minions,
                player: {
                    x: player.x,
                    y: player.y,
                    position: player.position,
                },
            });
        }
    }
}

io.on('connection', socket => {
    let p = {
        x: class_map.size * Math.floor(class_map.width / 2),
        y: class_map.size,
        speed: 2.5,
        score: 0,
        name: '',
        character: 'img01',
        size: 20,
        id: socket.id,
        position: 0,
        count: 0,
        srcX: 24,
        srcY: 32,
    };

    socket.emit('player', p);
    socket.emit('foods', foods);
    socket.emit('enemies', enemies);
    socket.emit('map_config', {
        size: class_map.size,
        width: class_map.width,
        chunkRows: class_map.chunkRows,
    });
    socket.on('join_game', selection => {
        if (class_players.all_players[socket.id]) {
            socket.emit('joined_game', class_players.all_players[socket.id]);
            return;
        }

        const name = selection && typeof selection.name === 'string'
            ? selection.name.trim().slice(0, 20)
            : '';
        const character = selection && selection.character;
        if (!name) {
            socket.emit('join_error', 'Digite um nome para continuar.');
            return;
        }
        if (!player_characters.includes(character)) {
            socket.emit('join_error', 'Selecione um personagem válido.');
            return;
        }

        p.name = name;
        p.character = character;
        class_players.set_player(p);
        reconcile_enemies();
        socket.emit('joined_game', p);
        io.emit('other_players', get_world_players());
        io.emit('enemies', enemies);
    });
    socket.on('map_chunk_request', chunkY => {
        if (!Number.isSafeInteger(chunkY) || Math.abs(chunkY) > 10000000) {
            console.warn('Ignored invalid map chunk request:', chunkY);
            return;
        }
        socket.emit('map_chunk', class_map.get_chunk(chunkY));
    });
    socket.on('disconnect', () => {
        class_players.remove_player(socket.id);
        delete boss_fights[socket.id];
        reconcile_enemies();
        io.emit('enemies', enemies);
        io.emit('other_players', get_world_players());
    });
    socket.on('message', (e) => {
        if (!class_players.all_players[socket.id] || !e || typeof e !== 'object') {
            return;
        }
        e.id = socket.id;
        const fight = boss_fights[socket.id];
        if (fight) {
            if (fight.mechanic === 'run') {
                const currentPlayer = class_players.all_players[socket.id];
                const course = fight.course;
                let nextX = Math.max(course.size, Math.min(
                    e.x,
                    course.width * course.size - course.size - e.size
                ));
                let nextY = Math.max(course.finishY, Math.min(e.y, course.startY));
                if (overlaps_tiles(nextX, currentPlayer.y, e.size, course.tile, course.size)) {
                    nextX = currentPlayer.x;
                }
                if (overlaps_tiles(nextX, nextY, e.size, course.tile, course.size)) {
                    nextY = currentPlayer.y;
                }
                e.x = nextX;
                e.y = nextY;
                delete e.runScreenY;
                if (![0, 1, 2, 3].includes(e.position)) {
                    e.position = currentPlayer.position;
                }
            } else {
                const arenaWidth = class_map.width * class_map.size;
                const arenaHeight = 11 * class_map.size;
                e.x = Math.max(class_map.size, Math.min(e.x, arenaWidth - class_map.size - e.size));
                e.y = Math.max(class_map.size, Math.min(e.y, arenaHeight - class_map.size - e.size));
            }
        }
        class_players.set_player(e);
        socket.broadcast.emit('other_players', get_world_players());
    });
    socket.on('fireball', () => {
        attack_boss(socket.id);
    });
});

setInterval(() => {
    check_collide_foods();
    reconcile_enemies();
    for (let enemy of enemies) {
        enemy.move(class_map, class_players.all_players, enemies);
    }
    check_collide_enemy();
    update_boss_fights();
    io.emit('enemies', enemies);
}, 1000 / 60);

server.listen(PORT);
