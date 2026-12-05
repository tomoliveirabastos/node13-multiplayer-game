class Mundo{
    constructor(){}
    run(){
        map.render();
        player.render();
        if (gameMode === 'boss_run') {
            bossRunEnemies.forEach(enemy => enemy.render());
            bossFireballs.forEach(fireball => {
                ctx.beginPath();
                ctx.fillStyle = '#ff6a00';
                ctx.arc(
                    fireball.x + fireball.size / 2,
                    fireball.y + fireball.size / 2,
                    fireball.size / 2,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            });
            ctx.fillStyle = '#2e8b57';
            ctx.fillRect(
                map.size,
                bossRunFinishY,
                map.width * map.size - map.size * 2,
                4
            );
            ctx.fillStyle = 'black';
            ctx.font = '16px Georgia';
            ctx.fillText('Alcance a linha de chegada', cam.cx + 10, cam.cy + 24);
            ctx.fillStyle = '#2e8b57';
            ctx.fillText('CHEGADA', map.size + 8, bossRunFinishY - 6);
        } else if (gameMode === 'boss') {
            bossMinions.forEach(minion => minion.render());
            if (boss) {
                boss.render();
                ctx.fillStyle = '#8b0000';
                ctx.fillRect(boss.x, boss.y - 12, boss.size, 7);
                ctx.fillStyle = '#32cd32';
                ctx.fillRect(boss.x, boss.y - 12, boss.size * boss.hp / boss.maxHp, 7);
            }
            bossFireballs.forEach(fireball => {
                ctx.beginPath();
                ctx.fillStyle = '#ff6a00';
                ctx.arc(
                    fireball.x + fireball.size / 2,
                    fireball.y + fireball.size / 2,
                    fireball.size / 2,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            });
            enemyFireballs.forEach(fireball => {
                ctx.beginPath();
                ctx.fillStyle = '#b22222';
                ctx.arc(
                    fireball.x + fireball.size / 2,
                    fireball.y + fireball.size / 2,
                    fireball.size / 2,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            });
            ctx.fillStyle = 'black';
            ctx.font = '16px Georgia';
            ctx.fillText(`Vidas: ${bossLives}`, cam.cx + 10, cam.cy + 24);
            const mechanicLabels = {
                chase: 'Mecânica: Perseguição',
                summon: 'Mecânica: Invoca inimigos',
                fireball: 'Mecânica: Bola de fogo',
                dracula_platform: 'Dracula: pule, esquive, defenda e ataque',
            };
            ctx.fillText(mechanicLabels[bossMechanic] || '', cam.cx + 10, cam.cy + 44);
            if (bossStatus === 'won') {
                ctx.font = '30px Georgia';
                ctx.fillText('Chefe derrotado!', cam.cx + 50, cam.cy + 200);
            }
        } else {
            foods.forEach(food => food.render());
            enemies.forEach(enemy => enemy.render());
            otherPlayers.render();
        }
    }

}