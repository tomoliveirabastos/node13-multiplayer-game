const enemySpriteImages = {
    enemy: new Image(),
    dracula: new Image(),
};
enemySpriteImages.enemy.src = 'sprite/enemy.png';
enemySpriteImages.dracula.src = 'sprite/dracula.png';

class Enemy{
    constructor(){
        this.x = 0;
        this.y = 0;
        this.size = 0;
    }

    render(){
        const character = this.character === 'dracula' ? 'dracula' : 'enemy';
        const img = enemySpriteImages[character];
        if (!img.complete || img.naturalWidth === 0) { return; }
        if (character === 'dracula') {
            const frameWidth = img.width / 8;
            const frameHeight = img.height / 4;
            const width = this.width || this.size;
            const height = this.height || this.size;
            this.draw_shadow(this.x + width / 2, this.y + height - 2, width);
            const frame = Math.floor(Date.now() / 130) % 8;
            ctx.drawImage(
                img,
                frameWidth * frame,
                frameHeight * (this.position || 0),
                frameWidth,
                frameHeight,
                this.x,
                this.y,
                width,
                height
            );
            return;
        }
        this.draw_shadow(this.x + this.size / 2, this.y + this.size - 2, this.size);
        ctx.drawImage(img, this.x, this.y, this.size, this.size);
    }

    draw_shadow(centerX, groundY, width) {
        if (!width) { return; }
        const gradient = ctx.createRadialGradient(centerX, groundY, 1, centerX, groundY, width * 0.65);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
        gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(centerX, groundY, width * 0.58, Math.max(4, width * 0.14), 0, 0, Math.PI * 2);
        ctx.fill();
    }
}
let enemies = [];
let boss = null;
let bossLives = 0;
let bossFireballs = [];
let enemyFireballs = [];
let bossMinions = [];
let bossRunEnemies = [];
let bossRunFinishY = 0;
let bossRunScrollY = 0;
let bossMechanic = '';
let bossStatus = '';
let gameMode = 'world';