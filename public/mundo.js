class Mundo{
    constructor(){}
    run(){
        map.render();
        food.render();
        player.render();
        enemies.forEach(enemy => enemy.render());
        otherPlayers.render();
    }

}