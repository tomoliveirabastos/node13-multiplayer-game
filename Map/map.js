class Map {
    constructor() {
        this.size = 40;
        this.width = 120;
        this.chunkRows = 32;
        this.seed = 0x4d595df4;
    }

    is_wall(column, row) {
        if (column === 0 || column === this.width - 1) {
            return true;
        }

        if (column === Math.floor(this.width / 2)) {
            return false;
        }

        let value = Math.imul(column + 1, 374761393) ^
            Math.imul(row + 1, 668265263) ^
            this.seed;
        value = Math.imul(value ^ (value >>> 13), 1274126177);
        return ((value ^ (value >>> 16)) >>> 0) % 100 < 18;
    }

    get_chunk(chunkY) {
        const tile = [];
        const no_tile = [];
        const firstRow = chunkY * this.chunkRows;

        for (let row = firstRow; row < firstRow + this.chunkRows; row++) {
            for (let column = 0; column < this.width; column++) {
                const position = { x: column * this.size, y: row * this.size };
                if (this.is_wall(column, row)) {
                    tile.push(position);
                } else {
                    no_tile.push(position);
                }
            }
        }

        return { chunkY, tile, no_tile };
    }

    get_boss_arena() {
        const height = 11;
        const tile = [];
        const no_tile = [];

        for (let row = 0; row < height; row++) {
            for (let column = 0; column < this.width; column++) {
                const position = { x: column * this.size, y: row * this.size };
                if (row === 0 || row === height - 1 || column === 0 || column === this.width - 1) {
                    tile.push(position);
                } else {
                    no_tile.push(position);
                }
            }
        }

        return { size: this.size, width: this.width, height, tile, no_tile };
    }

    get_dracula_arena() {
        const width = this.width + 8;
        const height = 16;
        const tile = [];
        const referenceWidth = 25;
        const scaleColumn = column => Math.round(
            column * (width - 1) / (referenceWidth - 1)
        );
        const platforms = [
            [13, 2, 6],
            [13, 9, 13],
            [11, 6, 10],
            [11, 16, 20],
            [9, 2, 6],
            [9, 12, 16],
            [9, 20, 23],
            [7, 7, 11],
            [7, 17, 21],
            [5, 3, 7],
            [5, 13, 17],
            [5, 20, 23],
            [3, 8, 12],
            [3, 18, 22],
        ];
        const platformTiles = new Set();

        for (const [row, referenceFirstColumn, referenceLastColumn] of platforms) {
            const firstColumn = scaleColumn(referenceFirstColumn);
            const platformLength = referenceLastColumn - referenceFirstColumn;
            const lastColumn = Math.min(width - 2, firstColumn + platformLength);
            for (let column = firstColumn; column <= lastColumn; column++) {
                platformTiles.add(`${row}:${column}`);
            }
        }

        for (let row = 0; row < height; row++) {
            for (let column = 0; column < width; column++) {
                const isPlatform = platformTiles.has(`${row}:${column}`);
                const isSolid = column === 0 || column === width - 1 ||
                    row === height - 1 || isPlatform;
                if (isSolid) {
                    tile.push({
                        x: column * this.size,
                        y: row * this.size,
                        platform: isPlatform,
                    });
                }
            }
        }

        return {
            size: this.size,
            width,
            height,
            tile,
            no_tile: [],
            background: 'sprite/castelo_dracula.png',
        };
    }

    get_boss_run_course() {
        const height = 60;
        const anchorY = this.size * 5;
        const viewportHeight = 400;
        const playerStartY = (height - 5) * this.size;
        const startY = (height - 2) * this.size;
        const finishY = anchorY;
        const tile = [];
        const no_tile = [];
        const enemies = [];
        const obstacleGaps = {};

        for (let row = 10; row < height - 9; row += 8) {
            obstacleGaps[row] = Math.floor(Math.random() * (this.width - 5)) + 2;
        }

        for (let row = 0; row < height; row++) {
            for (let column = 0; column < this.width; column++) {
                const position = { x: column * this.size, y: row * this.size };
                let isWall = row === 0 || row === height - 1 ||
                    column === 0 || column === this.width - 1;

                if (!isWall && obstacleGaps[row] !== undefined) {
                    isWall = column !== obstacleGaps[row] && column !== obstacleGaps[row] + 1;
                } else if (!isWall) {
                    isWall = this.is_wall(column, row + 1000);
                }
                if (row === 5 || (row === height - 5 && column === Math.floor(this.width / 2))) {
                    isWall = false;
                }

                if (isWall) {
                    tile.push(position);
                } else {
                    no_tile.push(position);
                }
            }
        }

        for (let row = 12; row < height - 3; row += 8) {
            const availableColumns = [];
            for (let column = 1; column < this.width - 1; column++) {
                if (!this.is_wall(column, row + 1000)) {
                    availableColumns.push(column);
                }
            }
            const column = availableColumns[Math.floor(Math.random() * availableColumns.length)];
            enemies.push({ x: column * this.size, y: row * this.size, size: 20 });
        }

        return {
            size: this.size,
            width: this.width,
            height,
            viewportHeight,
            playerStartY,
            startY,
            anchorY,
            finishY,
            tile,
            no_tile,
            enemies,
        };
    }

    get_tiles(minRow, maxRow, walls) {
        const tiles = [];

        for (let row = minRow; row < maxRow; row++) {
            for (let column = 0; column < this.width; column++) {
                if (this.is_wall(column, row) === walls) {
                    tiles.push({ x: column * this.size, y: row * this.size });
                }
            }
        }

        return tiles;
    }

    get_tile(minRow, maxRow) {
        return this.get_tiles(minRow, maxRow, true);
    }

    get_no_tile(minRow, maxRow) {
        return this.get_tiles(minRow, maxRow, false);
    }
}

module.exports = new Map();
