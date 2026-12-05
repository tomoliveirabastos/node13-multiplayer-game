class Enemy{
    constructor(){
        this.x = 0;
        this.y = 0;
        this.size = 0;
    }

    render(){
        let img = new Image();
        img.src = "sprite/enemy.png";
        ctx.drawImage(img,this.x, this.y, this.size, this.size)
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