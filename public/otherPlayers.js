class OtherPlayers{
    constructor(){
        this.all_players =  {};
        this.images = {};
        Object.keys(playerSpritePaths).forEach(character => {
            const image = new Image();
            image.src = playerSpritePaths[character];
            this.images[character] = image;
        });
    }
    render(){
        let e = this.all_players;
        let keys = Object.keys(e);
        for(let i = 0; i< keys.length; i++){
            if(socket.id !== keys[i]){
                const otherPlayer = e[keys[i]];
                const img = this.images[otherPlayer.character] || this.images.img01;
                if(e[keys[i]].count > 7){ e[keys[i]].count = 0;}
                ctx.font = "15px Georgia";
                ctx.fillText(`${otherPlayer.name}`, otherPlayer.x - 40, otherPlayer.y - 20);
        
                ctx.font = "15px Georgia";
                ctx.fillText(`Score: ${otherPlayer.score}`, otherPlayer.x - 40, otherPlayer.y - 5);
                ctx.drawImage(
                    img,
                    otherPlayer.srcX * otherPlayer.count, 
                    otherPlayer.srcY * otherPlayer.position, 
                    img.width/8, 
                    img.height/4,
                    otherPlayer.x, otherPlayer.y, 
                    img.width/8,
                    img.height/4
                );
            }
        }
    }
}
let otherPlayers = new OtherPlayers();