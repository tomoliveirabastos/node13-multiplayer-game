const playerSpritePaths = {
    img: 'sprite/img.png',
    img01: 'sprite/img01.png',
    hero_img: 'sprite/hero_img.png',
};

class Player{
    constructor(){
        this.x = 0;
        this.y = 0;
        this.size = 0;
        this.id = 0;
        this.speed = 0;
        this.count = 0;
        this.position = 0;
        this.img = new Image();
        this.spritePath = '';
        this.srcX = 24;
        this.srcY = 32;
        this.score = 0;
        this.name = '';
        this.character = 'img01';
        this.game_world = null;
    }
    render(){
        if (!(gameMode === 'boss' && bossMechanic === 'dracula_platform')) {
            this.check_collide();
        }
        this.set_score();
        const spritePath = playerSpritePaths[this.character] || playerSpritePaths.img01;
        if (this.spritePath !== spritePath) {
            this.img.src = spritePath;
            this.spritePath = spritePath;
        }
        if(this.count > 7){ this.count = 0;}
        const platformMode = gameMode === 'boss' && bossMechanic === 'dracula_platform';
        const frameWidth = this.img.width / 8;
        const frameHeight = this.img.height / 4;
        if (!frameWidth || !frameHeight) { return; }
        const drawX = platformMode ? this.x + (this.size - frameWidth) / 2 : this.x;
        const drawY = platformMode ? this.y + this.size - frameHeight : this.y;
        this.draw_shadow(drawX + frameWidth / 2, drawY + frameHeight - 2, frameWidth);
        ctx.drawImage(
            this.img,
            this.srcX * this.count,
            this.srcY * this.position,
            frameWidth,
            frameHeight,
            drawX,
            drawY,
            frameWidth,
            frameHeight
        );
        if (this.defending) {
            ctx.beginPath();
            ctx.strokeStyle = '#7ce8ff';
            ctx.lineWidth = 3;
            ctx.arc(
                this.x + this.size / 2,
                this.y + this.size / 2,
                this.size,
                0,
                Math.PI * 2
            );
            ctx.stroke();
        }
    }
    draw_shadow(centerX, groundY, width){
        const gradient = ctx.createRadialGradient(centerX, groundY, 1, centerX, groundY, width * 0.6);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
        gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.2)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(centerX, groundY, width * 0.52, Math.max(3, width * 0.13), 0, 0, Math.PI * 2);
        ctx.fill();
    }
    set_score(){
        ctx.save();
        ctx.font = "15px Georgia";
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(12, 9, 12, 0.85)';
        ctx.fillStyle = '#fff1c8';
        ctx.strokeText(this.name, this.x + this.size / 2, this.y - 20);
        ctx.fillText(this.name, this.x + this.size / 2, this.y - 20);
        ctx.font = "13px Georgia";
        ctx.fillStyle = '#f2d89b';
        ctx.strokeText(`Score: ${this.score}`, this.x + this.size / 2, this.y - 5);
        ctx.fillText(`Score: ${this.score}`, this.x + this.size / 2, this.y - 5);
        ctx.restore();
    }
    check_collide(){
        if(map){
            let tile = map.tile;
            for(let i = 0; i < tile.length; i++){
                let distX = (this.x + this.size/2) - (tile[i].x + map.size/2);
                let distY = (this.y + this.size/2) - (tile[i].y + map.size/2);
                let c_size = (this.size + map.size)/2;
                if(Math.abs(distX) < c_size && Math.abs(distY) < c_size){ 
                    let overX = c_size - Math.abs(distX);
                    let overY = c_size - Math.abs(distY);
                    if(overX > overY){this.y = distY > 0 ? this.y + overY : this.y - overY; }
                    if(overY > overX){this.x = distX > 0 ? this.x + overX : this.x - overX;}
                }
            }
        }
    }
}
let player = new Player();