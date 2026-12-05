class Map {
    constructor() {
        this.size = 40;
        this.width = 17;
        this.chunkRows = 16;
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
