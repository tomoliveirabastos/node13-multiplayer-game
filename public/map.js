class Map{
    constructor(){
        this.no_tile = [];
        this.tile = [];
        this.size = 0;
        this.width = 0;
        this.chunkRows = 0;
        this.chunks = {};
        this.requestedChunks = new Set();
        this.backgroundImage = null;
        this.floorImage = new Image();
        this.floorImage.onload = () => this.createTileTextures();
        this.stoneImage = new Image();
        this.stoneImage.onload = () => this.createTileTextures();
        this.floorTile = null;
        this.stoneTile = null;
        this.tileShadow = null;
        this.tileShadowPadding = 8;
        this.floorImage.src = "sprite/floor.jpg";
        this.stoneImage.src = "sprite/stone.jpg";
    }
    configure(config){
        this.size = config.size;
        this.width = config.width;
        this.chunkRows = config.chunkRows;
        this.createTileTextures();
        this.height = null;
        this.chunks = {};
        this.requestedChunks.clear();
        this.tile = [];
        this.no_tile = [];
        this.backgroundImage = null;
    }
    createTileTextures(){
        const createFace = image => {
            if (!this.size || !image.complete || !image.naturalWidth) { return null; }

            const texture = document.createElement('canvas');
            texture.width = this.size;
            texture.height = this.size;
            const textureContext = texture.getContext('2d');
            textureContext.drawImage(image, 0, 0, this.size, this.size);

            const shading = textureContext.createLinearGradient(0, 0, this.size, this.size);
            shading.addColorStop(0, 'rgba(255, 244, 208, 0.18)');
            shading.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
            shading.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
            textureContext.fillStyle = shading;
            textureContext.fillRect(0, 0, this.size, this.size);

            textureContext.lineWidth = 1;
            textureContext.strokeStyle = 'rgba(255, 241, 201, 0.28)';
            textureContext.beginPath();
            textureContext.moveTo(0.5, this.size - 0.5);
            textureContext.lineTo(0.5, 0.5);
            textureContext.lineTo(this.size - 0.5, 0.5);
            textureContext.stroke();
            textureContext.strokeStyle = 'rgba(0, 0, 0, 0.34)';
            textureContext.beginPath();
            textureContext.moveTo(this.size - 0.5, 0.5);
            textureContext.lineTo(this.size - 0.5, this.size - 0.5);
            textureContext.lineTo(0.5, this.size - 0.5);
            textureContext.stroke();
            return texture;
        };

        this.floorTile = createFace(this.floorImage);
        this.stoneTile = createFace(this.stoneImage);
        if (!this.size) { return; }

        const padding = this.tileShadowPadding;
        const shadow = document.createElement('canvas');
        shadow.width = this.size + padding * 2;
        shadow.height = this.size + padding * 2;
        const shadowContext = shadow.getContext('2d');
        shadowContext.shadowColor = 'rgba(0, 0, 0, 0.42)';
        shadowContext.shadowBlur = 7;
        shadowContext.shadowOffsetY = 4;
        shadowContext.fillStyle = 'rgba(0, 0, 0, 0.1)';
        shadowContext.fillRect(padding, padding, this.size, this.size);
        this.tileShadow = shadow;
    }
    set_boss_arena(arena){
        this.configure({ size: arena.size, width: arena.width, chunkRows: 0 });
        this.height = arena.height;
        this.tile = arena.tile;
        this.no_tile = arena.no_tile;
    }
    set_dracula_arena(arena){
        this.set_boss_arena(arena);
        this.backgroundImage = new Image();
        this.backgroundImage.src = arena.background;
    }
    set_chunk(chunk){
        if (!this.chunkRows || !this.requestedChunks.has(chunk.chunkY)) { return; }
        this.chunks[chunk.chunkY] = chunk;
        this.requestedChunks.delete(chunk.chunkY);
        this.update_tiles();
    }
    request_near(y, socket){
        if (!this.chunkRows || !this.size) { return; }

        let currentChunk = Math.floor(y / (this.size * this.chunkRows));
        let minChunk = currentChunk - 1;
        let maxChunk = currentChunk + 2;
        let changed = false;

        for (let chunkY of Object.keys(this.chunks).map(Number)) {
            if (chunkY < minChunk || chunkY > maxChunk) {
                delete this.chunks[chunkY];
                changed = true;
            }
        }
        for (let chunkY of this.requestedChunks) {
            if (chunkY < minChunk || chunkY > maxChunk) {
                this.requestedChunks.delete(chunkY);
            }
        }
        if (changed) { this.update_tiles(); }

        for (let chunkY = minChunk; chunkY <= maxChunk; chunkY++) {
            if (!this.chunks[chunkY] && !this.requestedChunks.has(chunkY)) {
                this.requestedChunks.add(chunkY);
                socket.emit('map_chunk_request', chunkY);
            }
        }
    }
    update_tiles(){
        this.tile = [];
        this.no_tile = [];
        for (let chunk of Object.values(this.chunks)) {
            this.tile.push(...chunk.tile);
            this.no_tile.push(...chunk.no_tile);
        }
    }
    render(){
        let t = this.tile;
        let n = this.no_tile;
        const margin = this.size + this.tileShadowPadding;
        const isVisible = tile =>
            tile.x + this.size + margin >= cam.cx &&
            tile.x - margin <= cam.cx + viewWidth &&
            tile.y + this.size + margin >= cam.cy &&
            tile.y - margin <= cam.cy + viewHeight;

        if (this.backgroundImage) {
            if (this.backgroundImage.complete && this.backgroundImage.naturalWidth > 0) {
                const targetWidth = this.width * this.size;
                const targetHeight = this.height * this.size;
                const imageRatio = this.backgroundImage.naturalWidth /
                    this.backgroundImage.naturalHeight;
                const targetRatio = targetWidth / targetHeight;
                let sourceX = 0;
                let sourceY = 0;
                let sourceWidth = this.backgroundImage.naturalWidth;
                let sourceHeight = this.backgroundImage.naturalHeight;
                if (imageRatio > targetRatio) {
                    sourceWidth = sourceHeight * targetRatio;
                    sourceX = (this.backgroundImage.naturalWidth - sourceWidth) / 2;
                } else {
                    sourceHeight = sourceWidth / targetRatio;
                    sourceY = (this.backgroundImage.naturalHeight - sourceHeight) / 2;
                }
                ctx.drawImage(
                    this.backgroundImage,
                    sourceX,
                    sourceY,
                    sourceWidth,
                    sourceHeight,
                    0,
                    0,
                    targetWidth,
                    targetHeight
                );
            } else {
                ctx.fillStyle = '#17121b';
                ctx.fillRect(0, 0, this.width * this.size, this.height * this.size);
            }
        }
        for(let i = 0; i < this.tile.length; i++){
            if (!isVisible(t[i])) { continue; }
            ctx.drawImage(
                this.floorTile || this.floorImage,
                t[i].x,
                t[i].y,
                this.size,
                this.size
            );
        }
        if (!this.backgroundImage) {
            for(let i = 0; i < this.no_tile.length; i++){
                if (!isVisible(n[i])) { continue; }
                ctx.drawImage(
                    this.stoneTile || this.stoneImage,
                    n[i].x,
                    n[i].y,
                    this.size,
                    this.size
                );
            }
        }
        if (this.tileShadow) {
            const padding = this.tileShadowPadding;
            for (const tile of t) {
                if (!isVisible(tile)) { continue; }
                ctx.drawImage(this.tileShadow, tile.x - padding, tile.y - padding);
            }
        }
    }
}
let map = new Map();