class Mundo{
    constructor(){}
    run(){
        map.render();
        foods.forEach(food => food.render());
        player.render();
        enemies.forEach(enemy => enemy.render());
        otherPlayers.render();
    }

}