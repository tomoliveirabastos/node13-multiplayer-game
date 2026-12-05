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
                if (player.score >= 15) {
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

let enter_boss_fight = player => {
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
            hp: 10,
            maxHp: 10,
            speed: 0.45,
        },
        lives: 1,
        maxLives: 1,
        fireballs: [],
        lastAttackAt: 0,
        status: 'fighting',
    };

    io.to(player.id).emit('boss_start', {
        player: {
            x: player.x,
            y: player.y,
            size: player.size,
            score: player.score,
            position: player.position,
        },
        map: arena,
        boss: boss_fights[player.id].boss,
        lives: boss_fights[player.id].lives,
        fireballs: boss_fights[player.id].fireballs,
    });
    io.emit('other_players', get_world_players());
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

let update_boss_fights = () => {
    for (let [playerId, fight] of Object.entries(boss_fights)) {
        const player = class_players.all_players[playerId];
        if (!player || fight.status !== 'fighting') {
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

        if (overlaps(player.x, player.y, player.size, boss)) {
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
            if (overlaps(fireball.x, fireball.y, fireball.size, boss)) {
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
                lives: fight.lives,
                fireballs: fight.fireballs,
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
        size: 20,
        id: socket.id,
    };
    class_players.set_player(p);
    reconcile_enemies();

    socket.emit('player', p);
    socket.emit('foods', foods);
    socket.emit('enemies', enemies);
    socket.emit('map_config', {
        size: class_map.size,
        width: class_map.width,
        chunkRows: class_map.chunkRows,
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
        const fight = boss_fights[e.id];
        if (fight) {
            const arenaWidth = class_map.width * class_map.size;
            const arenaHeight = 11 * class_map.size;
            e.x = Math.max(class_map.size, Math.min(e.x, arenaWidth - class_map.size - e.size));
            e.y = Math.max(class_map.size, Math.min(e.y, arenaHeight - class_map.size - e.size));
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
