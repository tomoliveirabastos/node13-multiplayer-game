
let socket = io(window.location.href);
socket.on('player', (e)=>{
    player.x = e.x;
    player.y = e.y;
    player.id = e.id;
    player.size = 20;
    player.speed = e.speed;
    player.score = e.score;
});
socket.on('other_players', (e) =>{ otherPlayers.all_players = e; });
socket.on('foods', (e)=>{
    foods = e.map(food => Object.assign(new Food(), food));
});
socket.on('map_config', (e)=>{
    map.configure(e);
    player.game_world = { max_width: e.width * e.size };
    map.request_near(player.y, socket);
});
socket.on('map_chunk', (e)=>{ map.set_chunk(e); });
socket.on('boss_start', (e)=>{
    setMusic('boss');
    gameMode = 'boss';
    bossStatus = 'fighting';
    boss = Object.assign(new Enemy(), e.boss);
    bossRunEnemies = [];
    bossRunFinishY = 0;
    bossMechanic = e.mechanic;
    bossLives = e.lives;
    bossFireballs = e.fireballs;
    enemyFireballs = e.enemyFireballs;
    bossMinions = e.minions.map(minion => Object.assign(new Enemy(), minion));
    player.x = e.player.x;
    player.y = e.player.y;
    player.size = e.player.size;
    player.score = e.player.score;
    player.position = e.player.position;
    player.defending = false;
    player.dodging = false;
    if (e.mechanic === 'dracula_platform') {
        map.set_dracula_arena(e.map);
    } else {
        map.set_boss_arena(e.map);
    }
    player.game_world = {
        max_width: e.map.width * e.map.size,
        max_height: e.map.height * e.map.size,
    };
    otherPlayers.all_players = {};
    cam.cx = 0;
    cam.cy = 0;
    document.getElementById('attack-button').hidden = false;
    document.getElementById('platform-controls').hidden =
        e.mechanic !== 'dracula_platform';
});
socket.on('boss_run_start', (e)=>{
    setMusic('boss');
    gameMode = 'boss_run';
    bossStatus = 'running';
    boss = null;
    bossLives = 0;
    bossFireballs = [];
    enemyFireballs = [];
    bossMinions = [];
    bossMechanic = 'run';
    bossRunEnemies = e.enemies.map(enemy => Object.assign(new Enemy(), enemy));
    bossRunFinishY = e.finishY;
    bossRunScrollY = e.scrollY;
    player.x = e.player.x;
    player.y = e.player.y;
    player.size = e.player.size;
    player.score = e.player.score;
    player.position = e.player.position;
    map.set_boss_arena(e.map);
    player.game_world = {
        max_width: e.map.width * e.map.size,
        max_height: e.map.height * e.map.size,
    };
    otherPlayers.all_players = {};
    cam.cx = 0;
    cam.cy = bossRunScrollY;
    document.getElementById('attack-button').hidden = false;
    document.getElementById('platform-controls').hidden = true;
});
socket.on('boss_run_state', (e)=>{
    if (gameMode !== 'boss_run') { return; }
    player.x = e.player.x;
    player.y = e.player.y;
    player.position = e.player.position;
    bossRunEnemies = e.enemies.map(enemy => Object.assign(new Enemy(), enemy));
    bossFireballs = e.fireballs;
    bossRunFinishY = e.finishY;
    bossRunScrollY = e.scrollY;
});
socket.on('boss_state', (e)=>{
    if (gameMode !== 'boss' || !boss) { return; }
    Object.assign(boss, e.boss);
    bossMechanic = e.mechanic;
    bossLives = e.lives;
    bossFireballs = e.fireballs;
    enemyFireballs = e.enemyFireballs;
    bossMinions = e.minions.map(minion => Object.assign(new Enemy(), minion));
    player.x = e.player.x;
    player.y = e.player.y;
    player.position = e.player.position;
    player.defending = Boolean(e.player.defending);
    player.dodging = Boolean(e.player.dodging);
});
socket.on('boss_victory', (e)=>{
    if (!boss) { return; }
    Object.assign(boss, e.boss);
    bossLives = e.lives;
    bossFireballs = [];
    bossStatus = 'won';
    document.getElementById('attack-button').hidden = true;
});
socket.on('normal_stage', (e)=>{
    setMusic('world');
    gameMode = 'world';
    bossStatus = '';
    boss = null;
    bossLives = 0;
    bossFireballs = [];
    enemyFireballs = [];
    bossMinions = [];
    bossRunEnemies = [];
    bossRunFinishY = 0;
    bossRunScrollY = 0;
    bossMechanic = '';
    document.getElementById('platform-controls').hidden = true;
    player.x = e.player.x;
    player.y = e.player.y;
    player.size = e.player.size;
    player.score = e.player.score;
    player.position = e.player.position;
    player.defending = false;
    player.dodging = false;
    map.configure(e.map);
    player.game_world = { max_width: e.map.width * e.map.size };
    map.request_near(player.y, socket);
    cam.cx = 0;
    cam.cy = 0;
    otherPlayers.all_players = {};
    document.getElementById('attack-button').hidden = true;
});
socket.on('beep', (e)=>{
    let snd = new Audio("data:audio/wav;base64,//uQRAAAAWMSLwUIYAAsYkXgoQwAEaYLWfkWgAI0wWs/ItAAAGDgYtAgAyN+QWaAAihwMWm4G8QQRDiMcCBcH3Cc+CDv/7xA4Tvh9Rz/y8QADBwMWgQAZG/ILNAARQ4GLTcDeIIIhxGOBAuD7hOfBB3/94gcJ3w+o5/5eIAIAAAVwWgQAVQ2ORaIQwEMAJiDg95G4nQL7mQVWI6GwRcfsZAcsKkJvxgxEjzFUgfHoSQ9Qq7KNwqHwuB13MA4a1q/DmBrHgPcmjiGoh//EwC5nGPEmS4RcfkVKOhJf+WOgoxJclFz3kgn//dBA+ya1GhurNn8zb//9NNutNuhz31f////9vt///z+IdAEAAAK4LQIAKobHItEIYCGAExBwe8jcToF9zIKrEdDYIuP2MgOWFSE34wYiR5iqQPj0JIeoVdlG4VD4XA67mAcNa1fhzA1jwHuTRxDUQ//iYBczjHiTJcIuPyKlHQkv/LHQUYkuSi57yQT//uggfZNajQ3Vmz+Zt//+mm3Wm3Q576v////+32///5/EOgAAADVghQAAAAA//uQZAUAB1WI0PZugAAAAAoQwAAAEk3nRd2qAAAAACiDgAAAAAAABCqEEQRLCgwpBGMlJkIz8jKhGvj4k6jzRnqasNKIeoh5gI7BJaC1A1AoNBjJgbyApVS4IDlZgDU5WUAxEKDNmmALHzZp0Fkz1FMTmGFl1FMEyodIavcCAUHDWrKAIA4aa2oCgILEBupZgHvAhEBcZ6joQBxS76AgccrFlczBvKLC0QI2cBoCFvfTDAo7eoOQInqDPBtvrDEZBNYN5xwNwxQRfw8ZQ5wQVLvO8OYU+mHvFLlDh05Mdg7BT6YrRPpCBznMB2r//xKJjyyOh+cImr2/4doscwD6neZjuZR4AgAABYAAAABy1xcdQtxYBYYZdifkUDgzzXaXn98Z0oi9ILU5mBjFANmRwlVJ3/6jYDAmxaiDG3/6xjQQCCKkRb/6kg/wW+kSJ5//rLobkLSiKmqP/0ikJuDaSaSf/6JiLYLEYnW/+kXg1WRVJL/9EmQ1YZIsv/6Qzwy5qk7/+tEU0nkls3/zIUMPKNX/6yZLf+kFgAfgGyLFAUwY//uQZAUABcd5UiNPVXAAAApAAAAAE0VZQKw9ISAAACgAAAAAVQIygIElVrFkBS+Jhi+EAuu+lKAkYUEIsmEAEoMeDmCETMvfSHTGkF5RWH7kz/ESHWPAq/kcCRhqBtMdokPdM7vil7RG98A2sc7zO6ZvTdM7pmOUAZTnJW+NXxqmd41dqJ6mLTXxrPpnV8avaIf5SvL7pndPvPpndJR9Kuu8fePvuiuhorgWjp7Mf/PRjxcFCPDkW31srioCExivv9lcwKEaHsf/7ow2Fl1T/9RkXgEhYElAoCLFtMArxwivDJJ+bR1HTKJdlEoTELCIqgEwVGSQ+hIm0NbK8WXcTEI0UPoa2NbG4y2K00JEWbZavJXkYaqo9CRHS55FcZTjKEk3NKoCYUnSQ0rWxrZbFKbKIhOKPZe1cJKzZSaQrIyULHDZmV5K4xySsDRKWOruanGtjLJXFEmwaIbDLX0hIPBUQPVFVkQkDoUNfSoDgQGKPekoxeGzA4DUvnn4bxzcZrtJyipKfPNy5w+9lnXwgqsiyHNeSVpemw4bWb9psYeq//uQZBoABQt4yMVxYAIAAAkQoAAAHvYpL5m6AAgAACXDAAAAD59jblTirQe9upFsmZbpMudy7Lz1X1DYsxOOSWpfPqNX2WqktK0DMvuGwlbNj44TleLPQ+Gsfb+GOWOKJoIrWb3cIMeeON6lz2umTqMXV8Mj30yWPpjoSa9ujK8SyeJP5y5mOW1D6hvLepeveEAEDo0mgCRClOEgANv3B9a6fikgUSu/DmAMATrGx7nng5p5iimPNZsfQLYB2sDLIkzRKZOHGAaUyDcpFBSLG9MCQALgAIgQs2YunOszLSAyQYPVC2YdGGeHD2dTdJk1pAHGAWDjnkcLKFymS3RQZTInzySoBwMG0QueC3gMsCEYxUqlrcxK6k1LQQcsmyYeQPdC2YfuGPASCBkcVMQQqpVJshui1tkXQJQV0OXGAZMXSOEEBRirXbVRQW7ugq7IM7rPWSZyDlM3IuNEkxzCOJ0ny2ThNkyRai1b6ev//3dzNGzNb//4uAvHT5sURcZCFcuKLhOFs8mLAAEAt4UWAAIABAAAAAB4qbHo0tIjVkUU//uQZAwABfSFz3ZqQAAAAAngwAAAE1HjMp2qAAAAACZDgAAAD5UkTE1UgZEUExqYynN1qZvqIOREEFmBcJQkwdxiFtw0qEOkGYfRDifBui9MQg4QAHAqWtAWHoCxu1Yf4VfWLPIM2mHDFsbQEVGwyqQoQcwnfHeIkNt9YnkiaS1oizycqJrx4KOQjahZxWbcZgztj2c49nKmkId44S71j0c8eV9yDK6uPRzx5X18eDvjvQ6yKo9ZSS6l//8elePK/Lf//IInrOF/FvDoADYAGBMGb7FtErm5MXMlmPAJQVgWta7Zx2go+8xJ0UiCb8LHHdftWyLJE0QIAIsI+UbXu67dZMjmgDGCGl1H+vpF4NSDckSIkk7Vd+sxEhBQMRU8j/12UIRhzSaUdQ+rQU5kGeFxm+hb1oh6pWWmv3uvmReDl0UnvtapVaIzo1jZbf/pD6ElLqSX+rUmOQNpJFa/r+sa4e/pBlAABoAAAAA3CUgShLdGIxsY7AUABPRrgCABdDuQ5GC7DqPQCgbbJUAoRSUj+NIEig0YfyWUho1VBBBA//uQZB4ABZx5zfMakeAAAAmwAAAAF5F3P0w9GtAAACfAAAAAwLhMDmAYWMgVEG1U0FIGCBgXBXAtfMH10000EEEEEECUBYln03TTTdNBDZopopYvrTTdNa325mImNg3TTPV9q3pmY0xoO6bv3r00y+IDGid/9aaaZTGMuj9mpu9Mpio1dXrr5HERTZSmqU36A3CumzN/9Robv/Xx4v9ijkSRSNLQhAWumap82WRSBUqXStV/YcS+XVLnSS+WLDroqArFkMEsAS+eWmrUzrO0oEmE40RlMZ5+ODIkAyKAGUwZ3mVKmcamcJnMW26MRPgUw6j+LkhyHGVGYjSUUKNpuJUQoOIAyDvEyG8S5yfK6dhZc0Tx1KI/gviKL6qvvFs1+bWtaz58uUNnryq6kt5RzOCkPWlVqVX2a/EEBUdU1KrXLf40GoiiFXK///qpoiDXrOgqDR38JB0bw7SoL+ZB9o1RCkQjQ2CBYZKd/+VJxZRRZlqSkKiws0WFxUyCwsKiMy7hUVFhIaCrNQsKkTIsLivwKKigsj8XYlwt/WKi2N4d//uQRCSAAjURNIHpMZBGYiaQPSYyAAABLAAAAAAAACWAAAAApUF/Mg+0aohSIRobBAsMlO//Kk4soosy1JSFRYWaLC4qZBYWFRGZdwqKiwkNBVmoWFSJkWFxX4FFRQWR+LsS4W/rFRb/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////VEFHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAU291bmRib3kuZGUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMjAwNGh0dHA6Ly93d3cuc291bmRib3kuZGUAAAAAAAAAACU=");  
    snd.play();
});
socket.on('my_score', (e)=>{ player.score = e; });
socket.on('enemies', (e)=>{
    enemies = e.map(({ x, y, size }) => Object.assign(new Enemy(), { x, y, size }));
});
