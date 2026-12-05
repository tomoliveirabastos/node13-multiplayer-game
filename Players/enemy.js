const directions = {
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 },
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
};

const overlaps = (x, y, size, entity) =>
    x < entity.x + entity.size &&
    x + size > entity.x &&
    y < entity.y + entity.size &&
    y + size > entity.y;

class Enemy {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 20;
        this.direction = 'DOWN';
        this.speed = 0.5;
        this.ownerId = null;
    }

    canMove(direction, tiles, tileSize, enemies = []) {
        const vector = directions[direction];
        const nextX = this.x + vector.x * this.speed;
        const nextY = this.y + vector.y * this.speed;

        const hitsWall = tiles.some(tile =>
            nextX < tile.x + tileSize &&
            nextX + this.size > tile.x &&
            nextY < tile.y + tileSize &&
            nextY + this.size > tile.y
        );
        const hitsEnemy = enemies.some(enemy =>
            enemy !== this &&
            nextX < enemy.x + enemy.size &&
            nextX + this.size > enemy.x &&
            nextY < enemy.y + enemy.size &&
            nextY + this.size > enemy.y
        );

        return !hitsWall && !hitsEnemy;
    }

    chooseDirection(tiles, tileSize, players, enemies = []) {
        const possibleDirections = Object.keys(directions).filter(direction =>
            this.canMove(direction, tiles, tileSize, enemies)
        );

        if (possibleDirections.length === 0) {
            return;
        }

        const targets = Object.values(players);
        if (targets.length === 0) {
            this.direction = possibleDirections[Math.floor(Math.random() * possibleDirections.length)];
            return;
        }

        const scoredDirections = possibleDirections.map(direction => {
            const vector = directions[direction];
            const nextX = this.x + vector.x * this.speed + this.size / 2;
            const nextY = this.y + vector.y * this.speed + this.size / 2;
            const distance = Math.min(...targets.map(player =>
                Math.hypot(nextX - (player.x + player.size / 2), nextY - (player.y + player.size / 2))
            ));

            return { direction, distance };
        });
        const bestDistance = Math.min(...scoredDirections.map(option => option.distance));
        const bestDirections = scoredDirections
            .filter(option => option.distance === bestDistance)
            .map(option => option.direction);
        this.direction = bestDirections[Math.floor(Math.random() * bestDirections.length)];
    }

    getNearbyPlayer(players, detectionRadius) {
        let nearestPlayer;
        let nearestDistance = detectionRadius;

        for (const player of Object.values(players)) {
            const distance = Math.hypot(
                this.x + this.size / 2 - (player.x + player.size / 2),
                this.y + this.size / 2 - (player.y + player.size / 2)
            );

            if (distance <= nearestDistance) {
                nearestDistance = distance;
                nearestPlayer = player;
            }
        }

        return nearestPlayer;
    }

    respawn(map, players = {}, enemies = [], nearPlayer) {
        const centerX = nearPlayer ? nearPlayer.x + nearPlayer.size / 2 : this.x + this.size / 2;
        const centerY = nearPlayer ? nearPlayer.y + nearPlayer.size / 2 : this.y + this.size / 2;
        const centerRow = Math.floor(centerY / map.size);
        const searchRows = Math.floor(map.chunkRows / 2);
        const maxDistance = map.size * 8;
        const minDistance = nearPlayer ? map.size * 2 : 0;
        const availableTiles = map.get_no_tile(
            centerRow - searchRows,
            centerRow + searchRows + 1
        ).filter(tile => {
            if (nearPlayer) {
                const distance = Math.hypot(
                    tile.x + this.size / 2 - centerX,
                    tile.y + this.size / 2 - centerY
                );
                if (distance < minDistance || distance > maxDistance) {
                    return false;
                }
            }

            return !(tile.x === this.x && tile.y === this.y) &&
                !Object.values(players).some(player => overlaps(tile.x, tile.y, this.size, player)) &&
                !enemies.some(enemy => enemy !== this && overlaps(tile.x, tile.y, this.size, enemy));
        });

        if (availableTiles.length === 0) {
            throw new Error('Cannot respawn enemy: no unoccupied map tile is available.');
        }

        const position = availableTiles[Math.floor(Math.random() * availableTiles.length)];
        this.x = position.x;
        this.y = position.y;
    }

    move(map, players = {}, enemies = []) {
        const currentRow = Math.floor(this.y / map.size);
        const tiles = map.get_tile(currentRow - 1, currentRow + 2);
        const nearbyPlayer = this.getNearbyPlayer(players, map.size * 5);

        if (nearbyPlayer) {
            this.chooseDirection(tiles, map.size, { target: nearbyPlayer }, enemies);
        } else if (!this.canMove(this.direction, tiles, map.size, enemies)) {
            this.chooseDirection(tiles, map.size, {}, enemies);
        }

        if (this.canMove(this.direction, tiles, map.size, enemies)) {
            const vector = directions[this.direction];
            this.x += vector.x * this.speed;
            this.y += vector.y * this.speed;
        }
    }
}

module.exports = Enemy;
