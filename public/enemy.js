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
            const frame = Math.floor(Date.now() / 130) % 8;
            ctx.drawImage(
                img,
                frameWidth * frame,
                frameHeight * (this.position || 0),
                frameWidth,
                frameHeight,
                this.x,
                this.y,
                this.width || this.size,
                this.height || this.size
            );
            return;
        }
        ctx.drawImage(img, this.x, this.y, this.size, this.size);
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