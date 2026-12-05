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
let player_spawn = {
    x: class_map.size * Math.floor(class_map.width / 2),
    y: class_map.size,
    size: 20,
};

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
        ...Object.values(class_players.all_players),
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
    for (let player of Object.values(class_players.all_players)) {
        for (let food of foods) {
            if (overlaps(player.x, player.y, player.size, food)) {
                player.score += 1;
                set_food_position(food, player.y);
                io.to(player.id).emit('my_score', player.score);
                io.to(player.id).emit('beep');
                io.emit('foods', foods);
                io.emit('other_players', class_players.all_players);
                break;
            }
        }
    }
}

let check_collide_enemy = () => {
    for (let player of Object.values(class_players.all_players)) {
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

let spawn_enemy_near_player = player => {
    let enemy = new Enemy(player.x, player.y);
    enemy.ownerId = player.id;
    enemy.respawn(class_map, class_players.all_players, enemies, player);
    return enemy;
}

let reconcile_enemies = () => {
    let players = Object.values(class_players.all_players);
    let maxDistance = class_map.size * class_map.chunkRows;

    enemies = enemies.filter(enemy => {
        let owner = class_players.all_players[enemy.ownerId];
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
        reconcile_enemies();
        io.emit('enemies', enemies);
    });
    socket.on('message', (e) => {
        class_players.set_player(e);
        socket.broadcast.emit('other_players', class_players.all_players);
    });
});

setInterval(() => {
    reconcile_enemies();
    for (let enemy of enemies) {
        enemy.move(class_map, class_players.all_players, enemies);
    }
    check_collide_foods();
    check_collide_enemy();
    io.emit('enemies', enemies);
}, 1000 / 60);

server.listen(PORT);
