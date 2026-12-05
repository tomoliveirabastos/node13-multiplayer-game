let foodImage = new Image();
foodImage.src = "sprite/cristal.png";

class Food {
    constructor() {
        this.id = 0;
        this.x = 0;
        this.y = 0;
        this.size = 20;
    }
    render() {
        ctx.drawImage(foodImage, this.x, this.y, this.size, this.size);
    }
}
let foods = [];