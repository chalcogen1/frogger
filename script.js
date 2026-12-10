"use strict";


// program
//

// key press detection
//
let _keymap = {};
let _input = new Input();

onkeydown = function (event) {
    const key = event.key;
    
    console.log(key);

    if (_keyList.includes(key)) {
        event.preventDefault();
        
        _keymap[key] = true;
    }
};

onkeyup = function (event) {
    const key = event.key;
    
    if (_keyList.includes(key)) {
        event.preventDefault();
        
        _keymap[key] = false;
    }
};


let _state = 0;         // current game state
let _data;              // current state data
let _pause = false;     // pause status
let _globalTime = 0;    // global timer
let _stateTime = 0;     // timer of current state


setState(STATE_TITLE);

setInterval(mainLoop, 1000.0 / REFRESHRATE);     // set game loop



function setState (state) {
    console.log("set state to " + state);

    _state = state;
    
    stateInit(state);
}


////////////////////
// initialization //
////////////////////
//
function stateInit (state) {
    _stateTime = 0;

    switch (state) {
    case STATE_TITLE:
        break;

    case STATE_GAME:
        gameInit();
        break;
        
    case STATE_GAMEOVER:
        break;
    }
}
    
    
    
function gameInit () {
    _data = new GameData(0);
}


////////////////
// game loops //
////////////////
//
/**
 * Update current state
 */
function mainLoop () {
    _input.update(_keymap);

    switch (_state) {
    case STATE_TITLE:
        loopTitle();
        break;

    case STATE_GAME:
        loopGame();
        break;

    case STATE_GAMEOVER:
        loopGameOver();
        break;
    }

    _stateTime++;
    _globalTime++;
}


/**
 * update the start screen
 */
function loopTitle () {
    drawTitle();

    if (_input.ok.push) {
        console.log("ok");
        setState(STATE_GAME);
    }
}


/**
 * draw title screen
 */
function drawTitle () {
    // draw backdrop
    //
    renderTiles(Tile.void, 0, 0, TILES_X, TILES_Y);

    // draw text
    //
    renderText(GAMEW * 0.5, GAMEH * 0.5, "Press Z to START", "white", "16px Arial", "center");
    renderText(GAMEW * 0.5, GAMEH * 0.5 + 32, "Use Arrow Keys to MOVE", "white", "16 Arial", "center");
    renderText(GAMEW * 0.5, GAMEH * 0.5 + 64, "Get to the other side to WIN", "white", "16 Arial", "center");
}


/**
 * update game over screen
 */
function loopGameOver () {
    drawGameOver();

    if (_input.ok.push) {
        setState(STATE_GAME);
    }
}


/**
 * draw gameover screen
 */
function drawGameOver () {
    // render red fade
    //
    let red = Math.max(0.0, 1.0 - _stateTime / 100);
    
    red *= red;

    let color = `#${Math.ceil(red * 255).toString(16)}0000`;

    renderClear(color);


    // render text
    //
    const score = (_data !== null) ? _data.score : null;
    const x = GAMEW * 0.5;
    const y = GAMEH * 0.5;
    
    renderText(x, y, "GAME OVER", "#FF2020", "bold 24px Arial", "center");

    if (score !== null) {
        renderText(x - 120, y + 32, "score:", "silver", "16px Arial", "left");
        renderText(x + 120, y + 32, score.getScore().toString(), "silver", "16px Arial", "right");

        renderText(x - 120, y + 52, "best:", "silver", "16px Arial", "left");
        renderText(x + 120, y + 52, score.getBest().toString(), "silver", "16px Arial", "right");
    }
    renderText(x, y + 96, "Press Z to start over", "white", "16px Arial", "center");
}



/**
 * Update, draw game objects
 */
function loopGame () {
    if (_input.plus.push) {     // cheat code for skipping
        console.log("skip");
        _data.progress = 5;
    }

    if (_input.pause.push) {    // pause toggle
        _pause ^= true;
        drawGame();
    }

    if (!_pause) {
        updateGameObjects();
        drawGame();

        // win check
        //
        if (_data.progress >= 5) {
            _data = _data.getNextLevel();
        }

        // game over check
        //
        else if (_data.isGameOver()) {
            setState(STATE_GAMEOVER);
        }
    }
}



function updateGameObjects () {
    _data.updateObjects();
    _data.frog.update(_input);

    if (!_data.frog.isRespawning()) {
        _data.tick();   // decrease timer
    }
}



function drawGame () {
    renderClear("black");

    // draw tiles
    //
    const tiles = _data.levelData.tiles;

    let tx;
    let ty;

    for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];                  // tile id
        const tileInfo = Tile.tileList[tile];   // tile info

        tx = (i % TILES_X) * TILESIZE;
        ty = Math.floor(i / TILES_X) * TILESIZE;

        renderImage(IMG_TILES, tx, ty, tileInfo.rectSource);
    }

    // draw objects
    //
    const objects = _data.objects;

    for (let i = 0; i < objects.length; i++) {
        const obj = objects[i];

        renderObj(obj);
    }

    renderFrog(_data.frog);     // draw player object
    renderScore(_data.score);   // draw score counter
    renderTime(_data.time);     // draw timer
    renderLives(_data.score.getLives()); // draw life count

    // draw pause fade
    //
    if (_pause) {
        const oldAlpha = CTX.globalAlpha;

        CTX.globalAlpha = 0.5;

        renderRect(0, 0, GAMEW, GAMEH, "#000020");

        CTX.globalAlpha = oldAlpha;

        renderText(GAMEW * 0.5, GAMEH * 0.5, "PAUSED", "white", "16px Arial", "center");
    }
}




///////////////
// rendering //
///////////////
//
/**
 * fill the whole canvas
 * @param {*} style 
 */
function renderClear (style) {
    const styleOld = CTX.fillStyle;

    CTX.fillStyle = style;
    CTX.fillRect(0, 0, GAMEW, GAMEH);
    CTX.fillStyle = styleOld;
}


/**
 * draw filled rectangle
 * @param {*} x 
 * @param {*} y 
 * @param {*} width 
 * @param {*} height 
 * @param {*} style 
 */
function renderRect (x, y, width, height, style) {
    const styleOld = CTX.fillStyle;

    CTX.fillStyle = style;
    CTX.fillRect(x, y, width, height);
    CTX.fillStyle = styleOld;
}


/**
 * draw an image texture
 * @param {*} img 
 * @param {*} x 
 * @param {*} y 
 * @param {*} rectSource 
 * @param {*} vecScale 
 */
function renderImage (img, x, y, rectSource = null, vecScale = null) {
    if (vecScale == null) {
        vecScale = Vector2.one;
    }
    
    if (rectSource == null) {
        rectSource = new Rectangle(0, 0, img.width, img.height);
    }

    CTX.drawImage(
        img, 
        rectSource.x, 
        rectSource.y, 
        rectSource.width, 
        rectSource.height, 
        Math.floor(x),  // floor position to prevent texture bleeding
        Math.floor(y),  //
        rectSource.width * vecScale.x, 
        rectSource.height * vecScale.y
    );
}


/**
 * draw an array of tiles
 * @param {*} tile 
 * @param {*} x 
 * @param {*} y 
 * @param {*} countX 
 * @param {*} countY 
 */
function renderTiles (tile, x, y, countX, countY) {
    const area = countX * countY;
    const rectSource = tile.rectSource;

    for (let i = 0; i < area; i++) {
        const tx = x + rectSource.width * (i % countX);
        const ty = y + rectSource.height * (Math.floor(i / countX));

        renderImage(IMG_TILES, tx, ty, rectSource, Vector2.one);
    }
}


/**
 * draw game object using its data
 * @param {Obj} obj 
 */
function renderObj (obj) {
    const flip = obj.getMotion().x < 0.0;   // objects going to the left should have flipped sprites
    const offset = obj.getVisualOffset();


    if (!obj.visible) {
        return;
    }

    let rect = obj.rectSource;
    let x = (obj.getX() + offset.x) * TILESIZE;
    let y = (obj.getY() + offset.y) * TILESIZE;
    let scale = new Vector2(1, 1);


    if (obj.mirroringEnabled && flip) {
        rect = rect.translate(rect.width, 0);
    }


    renderImage(obj.img, x, y, rect, scale);

    // draw screen wraparound leftside
    //
    if (obj.wrapAroundEnabled) {
        // special scenario for when a log is supposed to turn into a crocodile on next loop
        //
        if (obj.objType === OBJ_PLATFORM && obj.turnIntoCroc) {
            rect = new Rectangle(64 + 96 * flip, 128, 96, 32);
        }
        else if (obj.objType === OBJ_PLATFORM && obj.platformType === PLAT_CROC) {
            rect = new Rectangle(0, 192, 96, 32);
        }


        if (x < 0.0) {
            x = mod(x, GAMEW - rect.width);
            
            renderImage(obj.img, x, y, rect, scale);
        }
        // draw screen wraparound rightside
        //
        else if (x > GAMEW - rect.width) {
            x = mod(x, GAMEW - rect.width) - rect.width;
            
            renderImage(obj.img, x, y, rect, scale);
        }
    }
}


/**
 * draw frog object
 */
function renderFrog (obj) {
    const respawning = obj.isRespawning();


    if (respawning) {
        CTX.globalAlpha = 0.25 + 0.7 * (Math.floor(_globalTime / 12) % 2);
    }
    
    renderObj(obj);

    CTX.globalAlpha = 1.0;
}



/**
 * render a number
 * @param {Number}
 */
function renderNumber (x, y, value) {
    const symbolWidth = 24;

    let rect = new Rectangle(0, 0, symbolWidth, 32);

    do {
        const digit = value % 10;

        rect.x = digit * symbolWidth;
        x -= symbolWidth;

        renderImage(IMG_UI, x, y, rect);

        value = Math.floor(value / 10);
    }
    while (value > 0);
}


/**
 * render score object
 * @param {ObjScore} score 
 */
function renderScore (score) {
    renderNumber(GAMEW - 16, 8, score.getBest());       // hiscore
    renderNumber(GAMEW - 16, 48, score.getScore());     // score
}



/**
 * render timer
 * @param {Number} time time in frames
 */
function renderTime (time) {
    const seconds = Math.ceil(time / 60);

    renderImage(IMG_UI, 16, 8, new Rectangle(0, 32, 24, 24));
    renderNumber(96, 8, seconds);
}


/**
 * render amount of lives
 */
function renderLives (count) {
    const rect = new Rectangle(24, 32, 24, 24);

    let x = 0;
    let y = GAMEH - 28;

    for (let i = 0; i < count; i++) {
        x = 4 + i * rect.width;

        renderImage(IMG_UI, x, y, rect);
    }
}


/**
 * render text
 * @param {Number} x 
 * @param {Number} y 
 * @param {String} string 
 * @param {String} style
 * @param {String} font
 * @param {String} align
 */
function renderText (x, y, string, style, font, align = null) {
    if (align === null) {
        align = "left";
    }

    const styleOld = CTX.fillStyle;

    CTX.fillStyle = style;
    CTX.font = font;
    CTX.textAlign = align;
    CTX.textBaseline = "top";

    CTX.fillText(string, x, y);

    CTX.fillStyle = styleOld;
}
