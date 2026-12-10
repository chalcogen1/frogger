"use strict";

const CANVAS = document.getElementById("canvas"); 
const CTX = CANVAS.getContext("2d");

const GAMEW = CANVAS.width;     // game width
const GAMEH = CANVAS.height;    // game height
const TILESIZE = 32;

const TILES_X = GAMEW / TILESIZE;   // number of tiles horizontally
const TILES_Y = GAMEH / TILESIZE;   // number of tiles vertically

const REFRESHRATE = 60;  // game update rate/fps

const STORAGE_SCORE = "score";  // local storage key for score

const OBJ_NULL = 0;
const OBJ_FROG = 1;
const OBJ_CAR = 2;
const OBJ_PLATFORM = 3;
const OBJ_HAWK = 4;
const OBJ_CROC = 5;

const CAR_MINIVAN = 1;
const CAR_SPORTS = 2;
const CAR_SMALL = 3;
const CAR_BUS = 4;

const PLAT_LOG_LONG = 1;
const PLAT_LOG_MEDIUM = 2;
const PLAT_LOG_SHORT = 3;
const PLAT_TURT = 4;
const PLAT_TURT_FLIPPING = 5;
const PLAT_CROC = 6;
const PLAT_CROC_JAWS = 7;

const STATE_TITLE = 0;
const STATE_GAME = 1;
const STATE_GAMEOVER = 2;


let _keyList = [];

function defineKey (key) {
    _keyList.push(key);

    return key;
}

const KEY_RIGHT = defineKey("ArrowRight");
const KEY_DOWN = defineKey("ArrowDown");
const KEY_LEFT = defineKey("ArrowLeft");
const KEY_UP = defineKey("ArrowUp");
const KEY_PAUSE = defineKey("Escape");
const KEY_CTRL = defineKey("Control");
const KEY_PLUS = defineKey("+");
const KEY_OK = defineKey("z");


CTX.imageSmoothingEnabled = false;  // disable the disgusting filtering when scaling sprites


if (!Number.isInteger(TILES_X) || !Number.isInteger(TILES_Y)) {
    console.error(`Current playfield size (${GAMEW}, ${GAMEH}) is not divisible by tilesize (${TILESIZE})`);
}