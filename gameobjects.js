"use strict";

// game objects
//
/**
 * info for if key press is being pressed or not
 */
class InputInfo {
    hold = false;   // if input is being held
    push = false;   // if input was just pressed
    keyCode = 0;

    constructor (keyCode) {
        this.keyCode = keyCode;
    }


    update (hold) {
        this.push = !this.hold && hold;     // push is true when hold is true on current tick and this.hold was false on last tick
        this.hold = hold;
    }
}


class Input {
    right = new InputInfo(KEY_RIGHT);
    down = new InputInfo(KEY_DOWN);
    left = new InputInfo(KEY_LEFT);
    up = new InputInfo(KEY_UP);
    pause = new InputInfo(KEY_PAUSE);
    ctrl = new InputInfo(KEY_CTRL);
    plus = new InputInfo(KEY_PLUS);
    ok = new InputInfo(KEY_OK);

    /**
     * update input data using a { key, bool } map
     * @param {*} keymap 
     */
    update (keymap) {
        for (let key in keymap) {
            const value = keymap[key];

            switch (key) {
            case KEY_RIGHT:
                this.right.update(value);
                break;
                
            case KEY_DOWN:
                this.down.update(value);
                break;
                
            case KEY_LEFT:
                this.left.update(value);
                break;
                
            case KEY_UP:
                this.up.update(value);
                break;

            case KEY_PAUSE:
                this.pause.update(value);
                break;

            case KEY_CTRL:
                this.ctrl.update(value);
                break;

            case KEY_PLUS:
                this.plus.update(value);
                break;

            case KEY_OK:
                this.ok.update(value);
                break;
            }
        }
    }
}


class ObjScore {
    #lives = 3;
    #score = 0;
    #best = 0;

    constructor (score, lives = 3) {
        this.#score = score;
        this.#lives = lives;
        this.#best = localStorage.getItem(STORAGE_SCORE) ?? 0;  // retrieve highscore from local storage
    }


    getLives () {
        return this.#lives;
    }


    getScore () {
        return this.#score;
    }


    setScore (value) {
        if (value > this.#best) {
            this.#best = value;
            localStorage.setItem(STORAGE_SCORE, value);
        }

        this.#score = value;
    }


    setLives (value) {
        this.#lives = value;
    }


    setBest (value) {
        this.#best = value;
    }


    getBest () {
        return this.#best;
    }
}


class GameData {
    static timeMax = 45;
    static rankMin = 0.375;
    static rankMax = 1.25;
    static spawnPoint = new Vector2(7, 18);

    frog = new ObjFrog();
    objects = [];
    levelData = new LevelData();
    score = new ObjScore(0);
    hiscore = new ObjScore(0);
    level = 0;
    rank = 0.5;     // difficulty modifier
    progress = 0;   // amount of frogs finished, up to 5
    time = 0;
    timeLoss = 0;
    activeExtras = [];      // which extra enemies are currently active
    maxActiveExtras = 0;    // max amount of extras that can be active

    constructor (level) {
        this.rank = Math.min(GameData.rankMin + 0.05 * level, GameData.rankMax);
        this.frog = new ObjFrog(this);
        this.frog.setPos(GameData.spawnPoint.x, GameData.spawnPoint.y);
        this.setLevel(level);

        this.resetTime();
    }


    /**
     * set timer in seconds
     * @param {Number} seconds 
     */
    setTime (seconds) {
        this.time = seconds * REFRESHRATE;
    }


    /**
     * 
     * @returns time in seconds
     */
    getTimeSeconds () {
        return this.time / 60;
    }


    resetTime () {
        let time = Math.max(16, GameData.timeMax - this.level * 5 - this.progress);

        this.timeLoss = 0;
        this.setTime(time);
    }


    /**
     * code for when the player dies
     */
    onDeath () {
        const lives = this.score.getLives() - 1;

        this.score.setLives(lives);
        this.resetTime();
    }


    isGameOver () {
        return this.score.getLives() < 0;
    }


    /**
     * tick timer
     */
    tick () {
        if (this.time >= 0) {
            this.time--;
            this.timeLoss++;
        }
        else {
            this.frog.die();
        }
    }


    /**
     * sets stuff relating to the level
     * @param {Number} level 
     */
    setLevel (level) {
        this.level = level;

        const levelData = 0;
        const objectData = level;

        this.levelData = LevelData.levels[levelData].copy();
        this.spawnObjects(objectData);
    }


    /**
     * 
     * @returns new GameData where level is increased by 1
     */
    getNextLevel () {
        let data = new GameData(this.level + 1);

        data.score = this.score;

        return data;
    }


    /**
     * add an object to the object list
     * @param {Obj} obj 
     * @returns the same object
     */
    addObject (obj) {
        this.objects.push(obj);

        return obj;
    }


    updateObjects () {
        const count = this.objects.length;

        for (let i = 0; i < count; i++) {
            const obj = this.objects[i];

            obj.update();
        }
    }


    /**
     * 
     * @returns true if any platforms are or will turn into a crocodile on their next loop, otherwise false
     */
    containsHiddenCrocs () {
        return this.objects.findIndex((obj) => obj.objType === OBJ_PLATFORM && (obj.turnIntoCroc || obj.platformType === PLAT_CROC)) !== -1;
    }


    /**
     * frog has been delivered
     */
    frogUp () {
        const timeBonus = 100 * Math.floor(GameData.timeMax - this.timeLoss / REFRESHRATE);

        this.progress++;
        this.frog.setPos(GameData.spawnPoint.x, GameData.spawnPoint.y);
        this.score.setScore(this.score.getScore() + timeBonus);

        this.resetTime();
    }


    #addHawk (speed, level) {
        let count = clamp(Math.floor((level - 1) / 3) + 1, 0, 3);
        let spacing = 3;

        for (let i = 0; i < count; i++) {
            let hawk = this.addObject(new ObjHawk(this));

            hawk.setX(Math.floor(Math.random() * TILES_X));
            hawk.setY(-6 - spacing * i);
            hawk.setMotion(0, speed);
        }
    }


    #addCar (carType, x, y, speed) {
        let car = this.addObject(new ObjCar(this, carType));

        car.setPos(x, y);
        car.setMotion(speed, 0);

        return car;
    }


    #addPlatform (platformType, x, y, speed) {
        let platform = this.addObject(new ObjPlatform(this, platformType));

        platform.setPos(x, y);
        platform.setMotion(speed, 0);

        return platform;
    }


    #addTurtleLine (x, y, count, speed, flips = false) {
        const type = (flips) ? PLAT_TURT_FLIPPING : PLAT_TURT;

        for (let i = 0; i < count; i++) {
            this.#addPlatform(type, x + i, y, speed);
        }
    }


    spawnObjects (level) {
        let extras = [];
        
        if (level >= 1) {
            extras.push(OBJ_CROC);
        }
        if (level >= 3) {
            extras.push(OBJ_HAWK);
        }
        
        extras.length = 3;

        this.maxActiveExtras = Math.floor(level / 5) + 1;
        this.activeExtras = extras;

        const speedLow = 0.09 * this.rank;
        const speedMedium = 0.12 * this.rank;
        const speedHigh = 0.24 * this.rank;

        switch (level % 3) {
        case 0: {
            let y = 0;

            y = 6;
            this.#addPlatform(PLAT_LOG_MEDIUM, 0, y, speedLow);
            this.#addPlatform(PLAT_LOG_MEDIUM, 5, y, speedLow);
            this.#addPlatform(PLAT_LOG_MEDIUM, 10, y, speedLow);

            y = 7;
            this.#addTurtleLine(4, y, 3, -speedMedium);
            this.#addTurtleLine(10, y, 3, -speedMedium);
            this.#addTurtleLine(15, y, 2, -speedMedium);

            y = 8;
            this.#addTurtleLine(0, y, 4, -speedLow);
            this.#addTurtleLine(8, y, 2, -speedLow);

            y = 9;
            this.#addPlatform(PLAT_LOG_MEDIUM, 0, y, speedMedium);
            this.#addTurtleLine(5, y, 3, speedMedium);
            this.#addPlatform(PLAT_LOG_SHORT, 10, y, speedMedium);

            y = 10;
            this.#addPlatform(PLAT_LOG_LONG, 0, y, speedLow);
            this.#addTurtleLine(10, y, 3, speedLow);


            y = 12;
            this.#addCar(CAR_MINIVAN, 0, y, -speedMedium);
            this.#addCar(CAR_MINIVAN, 8, y, -speedMedium);

            y = 13;
            this.#addCar(CAR_SMALL, 0, y, -speedLow);
            this.#addCar(CAR_SMALL, 5, y, -speedLow);
            this.#addCar(CAR_SMALL, 10, y, -speedLow);

            y = 14;
            this.#addCar(CAR_SMALL, 0, y, speedLow);
            this.#addCar(CAR_SMALL, 2, y, speedLow);
            this.#addCar(CAR_SMALL, 10, y, speedLow);

            y = 15;
            this.#addCar(CAR_MINIVAN, 0, y, speedMedium);

            y = 16;
            this.#addCar(CAR_SMALL, 0, y, -speedLow);
            this.#addCar(CAR_SMALL, 3, y, -speedLow);
            this.#addCar(CAR_SMALL, 6, y, -speedLow);
            break;
        }

        case 1: {
            let y = 0;

            y = 6;
            this.#addPlatform(PLAT_LOG_LONG, 0, y, speedMedium);
            this.#addPlatform(PLAT_LOG_LONG, 8, y, speedMedium);

            y = 7;
            this.#addTurtleLine(5, y, 3, -speedLow, true);
            this.#addTurtleLine(12, y, 3, -speedLow);

            y = 8;
            this.#addPlatform(PLAT_LOG_MEDIUM, 4, y, speedLow);
            this.#addPlatform(PLAT_LOG_MEDIUM, 10, y, speedLow);

            y = 9;
            this.#addTurtleLine(0, y, 2, -speedMedium);
            this.#addTurtleLine(5, y, 2, -speedMedium, true);
            this.#addTurtleLine(10, y, 2, -speedMedium, true);

            y = 10;
            this.#addPlatform(PLAT_LOG_LONG, 0, y, speedMedium);


            y = 12;
            this.#addCar(CAR_BUS, 0, y, speedLow);
            this.#addCar(CAR_BUS, 5, y, speedLow);
            this.#addCar(CAR_MINIVAN, 10, y, speedLow);

            y = 13;
            this.#addCar(CAR_SMALL, 5, y, speedMedium);
            this.#addCar(CAR_SMALL, 7, y, speedMedium);
            this.#addCar(CAR_SMALL, 9, y, speedMedium);
            this.#addCar(CAR_SMALL, 11, y, speedMedium);

            y = 14;
            this.#addCar(CAR_MINIVAN, 0, y, -speedMedium);
            this.#addCar(CAR_SMALL, 5, y, -speedMedium);
            this.#addCar(CAR_MINIVAN, 8, y, -speedMedium);

            y = 15;
            this.#addCar(CAR_MINIVAN, 0, y, speedMedium);
            this.#addCar(CAR_MINIVAN, 5, y, speedMedium);

            y = 16;
            this.#addCar(CAR_MINIVAN, 0, y, speedLow);
            this.#addCar(CAR_SMALL, 4, y, speedLow);
            this.#addCar(CAR_MINIVAN, 10, y, speedLow);

            break;
        }

        case 2: {
            let y = 0;

            y = 6;
            this.#addTurtleLine(1, y, 2, speedMedium);
            this.#addTurtleLine(6, y, 2, speedMedium);
            this.#addTurtleLine(11, y, 2, speedMedium, true);

            y = 7;
            this.#addPlatform(PLAT_LOG_LONG, 2, y, -speedLow);
            this.#addPlatform(PLAT_LOG_SHORT, 10, y, -speedLow);

            y = 8;
            this.#addTurtleLine(0, y, 2, speedLow);
            this.#addTurtleLine(4, y, 2, speedLow, true);
            this.#addTurtleLine(8, y, 2, speedLow);
            this.#addTurtleLine(12, y, 2, speedLow, true);

            y = 9;
            this.#addPlatform(PLAT_LOG_MEDIUM, 0, y, -speedHigh);

            y = 10;
            this.#addPlatform(PLAT_LOG_LONG, 0, y, -speedLow);


            y = 12;
            this.#addCar(CAR_MINIVAN, 0, y, -speedLow);
            this.#addCar(CAR_MINIVAN, 5, y, -speedLow);
            this.#addCar(CAR_MINIVAN, 10, y, -speedLow);

            y = 13;
            this.#addCar(CAR_SMALL, 0, y, -speedMedium);
            this.#addCar(CAR_SMALL, 4, y, -speedMedium);
            this.#addCar(CAR_SMALL, 9, y, -speedMedium);
            this.#addCar(CAR_SMALL, 13, y, -speedMedium);

            y = 14;
            this.#addCar(CAR_SPORTS, 0, y, speedHigh);
            this.#addCar(CAR_SPORTS, 4, y, speedHigh);

            y = 15;
            this.#addCar(CAR_MINIVAN, 0, y, speedLow);
            this.#addCar(CAR_MINIVAN, 5, y, speedLow);
            this.#addCar(CAR_MINIVAN, 10, y, speedLow);

            y = 16;
            this.#addCar(CAR_MINIVAN, 0, y, -speedMedium);
            this.#addCar(CAR_MINIVAN, 5, y, -speedMedium);
            this.#addCar(CAR_MINIVAN, 10, y, -speedMedium);

            break;
        }
        }

        if (extras.includes(OBJ_HAWK)) {
            this.#addHawk(speedHigh, level);
        }
        
        if (extras.includes(OBJ_CROC)) {
            this.addObject(new ObjCroc(this));
        }
    }
}


class Collision {
    size = new Vector2(0, 0);
    offset = new Vector2(0, 0);

    constructor (size, offset) {
        this.size.x = size.x;
        this.size.y = size.y;

        if (offset !== null) {
            this.offset.x = offset.x;
            this.offset.y = offset.y;
        }
    }
}


class Obj {
    _pos = new Vector2(0, 0);
    _motion = new Vector2(0, 0);        // amount of units to move per tick
    _visualOffset = new Vector2(0, 0);  // position offset when rendering 
    img = null;
    parentState = null;
    rectSource = new Rectangle(0, 0, 0, 0);
    collision = new Collision(Vector2.zero, Vector2.zero);
    objType = OBJ_NULL;
    time = 0;
    mirroringEnabled = false;          
    collisionEnabled = false;
    wrapAroundEnabled = true;
    visible = true;


    constructor (parentState) {
        this.parentState = parentState;
    }


    /**
     * run this method when object wraps around screen
     */
    _onLoop () { }


    /**
     * set position to coordinate
     * @param {Number} x 
     * @param {Number} y 
     */
    setPos (x, y) {
        // screen wraparound
        //
        if (this.wrapAroundEnabled && (x < 0.0 || x >= TILES_X)) {
            x = mod(x, TILES_X);
            this._onLoop();
        }

        this._pos = new Vector2(x, y);
    }


    /**
     * move object by amount
     * @param {Number} x 
     * @param {Number} y 
     */
    addPos (x, y) {
        this.setPos(this._pos.x + x, this._pos.y + y);
    }


    /**
     * 
     * @returns object position as Vector2
     */
    getPos () {
        return this._pos;
    }


    /**
     * set X position only
     * @param {Number} x 
     */
    setX (x) {
        this.setPos(x, this._pos.y);
    }


    /**
     * set Y position only
     * @param {Number} y
     */
    setY (y) {
        this.setPos(this._pos.x, y);
    }


    /**
     * 
     * @returns X position
     */
    getX () {
        return this._pos.x;
    }


    /**
     * 
     * @returns Y position
     */
    getY () {
        return this._pos.y;
    }


    /**
     * 
     * @returns visual offset as Vector2
     */
    getVisualOffset () {
        return this._visualOffset;
    }


    /**
     * Set collision in tile units
     * @param {Number} halfWidth half of width 
     * @param {Number} halfHeight half of height
     */
    setCollision (halfWidth, halfHeight, offsetX = 0, offsetY = 0) {
        this.collision = new Collision(new Vector2(halfWidth, halfHeight), new Vector2(offsetX, offsetY));
    }


    /**
     * set object motion
     * @param {*} x 
     * @param {*} y 
     */
    setMotion (x, y) {
        this._motion = new Vector2(x, y);
    }


    /**
     * 
     * @returns motion as Vector2
     */
    getMotion () {
        return this._motion;
    };


    /**
     * set image used for rendering
     * @param {*} img 
     */
    setImage (img) {
        this.img = img;
    }


    /**
     * @returns Vector2 with half of sprite width and height
     */
    getSpriteOrigin () {
        return new Vector2(this.rectSource.width * 0.5, this.rectSource.height * 0.5); 
    }


    /**
     * 
     * @returns get the place on screen this object is covering as a Rectangle
     */
    getSpriteRect () {
        return new Rectangle(this._pos.x, this._pos.y, this.rectSource.width / TILESIZE, this.rectSource.height / TILESIZE);
    }


    /**
     * 
     * @returns gets the place on screen this object's collision is covering as a Rectangle
     */
    getCollisionRect () {
        const centerX = this._pos.x + this.rectSource.width / TILESIZE * 0.5;
        const centerY = this._pos.y + this.rectSource.height / TILESIZE * 0.5;

        const sizeX = this.collision.size.x;
        const sizeY = this.collision.size.y;
        
        const offsetX = this.collision.offset.x * ((this.mirroringEnabled && this._motion.x < 0) ? -1 : 1); 
        const offsetY = this.collision.offset.y; 

        return new Rectangle(centerX - sizeX + offsetX, centerY - sizeY + offsetY, sizeX * 2, sizeY * 2);
    }


    /**
     * 
     * @returns Vector2 containing current position of center of this object
     */
    getCenterPos () {
        let origin = this.getSpriteOrigin();

        origin.x /= TILESIZE;
        origin.y /= TILESIZE;

        origin.x += this._pos.x;
        origin.y += this._pos.y;

        return origin;
    }


    /**
     * set sprite bounds in texture
     * @param {*} x 
     * @param {*} y 
     * @param {*} width 
     * @param {*} height 
     */
    setSourceRect (x, y, width, height) {
        this.rectSource = new Rectangle(x, y, width, height);
    }


    #manageExObject () {
        const type = this.objType;
        const extras = this.parentState.activeExtras;

        // these objects do not count as extras
        //
        if (type === OBJ_CAR || type === OBJ_PLATFORM || type === OBJ_FROG || extras.length === 0) {
            return;
        }


        // make object active if its objType is included in the list of extras
        //
        // this.visible = extras.includes(this.objType);

    }


    update () {
        // update motion
        //
        if (!Vector2.equals(this._motion, Vector2.zero)) {
            this.addPos(this._motion.x, this._motion.y);
        }

        // collision check
        //
        const frog = this.parentState.frog;

        if (this.collisionEnabled && this.visible && Obj.isCollision(this, frog)) {
            this.onCollide(frog);
        }

        // manage exs
        //
        this.#manageExObject();

        // update time
        //
        this.time++;
    }


    onCollide (obj) { }


    /**
     * Check if there is collision between two objects
     * @param {Obj} obj1 
     * @param {Obj} obj2 
     * @returns true or false
     */
    static isCollision (obj1, obj2) {
        // use 4 rects to check if objects are colliding when considering screen wraparound
        //
        let rect1A = obj1.getCollisionRect();
        let rect1B = rect1A.translate(-TILES_X, 0);

        let rect2A = obj2.getCollisionRect();
        let rect2B = rect2A.translate(-TILES_X, 0);

        const isObj1Wrapping = obj1.wrapAroundEnabled && (obj1.objType !== OBJ_PLATFORM || !obj1.turnIntoCroc || obj1.getProgress() < 0.5) && (obj1._pos.x > TILES_X - obj1.rectSource.width / TILESIZE);
        const isObj2Wrapping = obj2.wrapAroundEnabled && (obj2.objType !== OBJ_PLATFORM || !obj2.turnIntoCroc || obj2.getProgress() < 0.5) && (obj2._pos.x > TILES_X - obj2.rectSource.width / TILESIZE);

        // check if these rectangles intersect
        //
        const intersect = 
            Rectangle.isIntersect(rect1A, rect2A) 
        ||  (isObj2Wrapping && Rectangle.isIntersect(rect1A, rect2B))
        ||  (isObj1Wrapping && Rectangle.isIntersect(rect1B, rect2A))
        ||  (isObj1Wrapping && isObj2Wrapping && Rectangle.isIntersect(rect1B, rect2B));

        // if (intersect) {
        //     console.log("collision");
        // }

        return intersect;

        // const size = Vector2.add(obj1.collision, obj2.collision);

        // return deltaX < size.x && deltaY < size.y;
    }
}


class ObjCar extends Obj {
    carType = 0;

    constructor (parentState, carType) {
        super(parentState);

        this.mirroringEnabled = true;
        this.collisionEnabled = true;
        this.objType = OBJ_CAR;
        this.setImage(IMG_OBJECTS);
        this.setCarType(carType);
    }
    
    
    setCarType (carType) {
        this.carType = carType;
        
        switch (carType) {
        case CAR_MINIVAN:
            this.setSourceRect(0, 32, 64, 32);
            this.setCollision(0.95, 0.4);
            break;

        case CAR_SPORTS:
            this.setSourceRect(0, 64, 64, 32);
            this.setCollision(0.95, 0.4);
            break;

        case CAR_SMALL:
            this.setSourceRect(128, 32, 32, 32);
            this.setCollision(0.45, 0.4);
            break;

        case CAR_BUS:
            this.setSourceRect(0, 96, 96, 32);
            this.setCollision(1.45, 0.4);
            break;
        }
    }


    update () {
        // car bump up and down effect
        //
        const rate = 1.5;
        const bumpHeight = -0.09375;
        const bobbingSpeed = Math.ceil(rate / this._motion.x);
        this._visualOffset.y = bumpHeight * (Math.floor(this.time / bobbingSpeed) % 2);

        super.update();
    }


    onCollide (obj) {
        if (obj.objType === OBJ_FROG) {
            obj.die();
        }
    }
}


class ObjCroc extends Obj {
    static rectPeek = new Rectangle(0, 128, 32, 32);
    static rectFull = new Rectangle(32, 128, 32, 32);

    phase = -1;


    constructor (parentState) {
        super(parentState);

        this.collisionEnabled = true;
        this.objType = OBJ_CROC;
        this.setCollision(0.45, 0.45);
        this.setImage(IMG_OBJECTS);
        this.visible = false;
    }


    #respawn () {
        this.phase = 0;
        this.visible = true;
        this.rectSource = structuredClone(ObjCroc.rectPeek);
        this.collision.offset.x = -1;

        // pick one of the five finishes to spawn at
        //
        const levelData = this.parentState.levelData;
        const first = new Vector2(1, 5);
        const rand = Math.floor(Math.random() * 5);

        for (let i = 0; i < 5; i++) {
            const x = first.x + rand * 3;

            // check if randomly selected tile is free
            //
            if (levelData.getTileIdAtPos(x, first.y) !== Tile.frog.id) {
                this.setPos(x, first.y);
                break;
            }
            // else shift over by 1 and try again
            //
            else {
                rand = mod(rand + 1, 5);
            }
        }
    }


    update () {
        const appearRate = 9 * REFRESHRATE;

        if (this.time % appearRate === appearRate - 1 && this.parentState.progress < 5) {
            this.#respawn();
        }
        
        if (this.phase >= 0) {
            this.phase++;

            if (this.phase === 30) {
                this.rectSource = structuredClone(ObjCroc.rectFull);
                this.collision.offset.x = 0;
            }
            else if (this.phase === 110) {
                this.rectSource = structuredClone(ObjCroc.rectPeek);
            }
            else if (this.phase === 120) {
                this.collision.offset.x = -1;
            }
            else if (this.phase >= 130) {
                this.visible = false;
                this.phase = -1;
            }
        }

        super.update();
    }


    onCollide (obj) {
        if (obj.objType === OBJ_FROG) {
            obj.die();
        }
    }
}


class ObjPlatform extends Obj {
    platformType = 0;
    canTurnIntoCroc = true;
    turnIntoCroc = false;

    constructor (parentState, platformType) {
        super(parentState);

        this.collisionEnabled = true;
        this.objType = OBJ_PLATFORM;
        this.setImage(IMG_OBJECTS);
        this.setPlatformType(platformType);
    }

    
    setPlatformType (platformType) {
        this.platformType = platformType;
        this.mirroringEnabled = false;

        switch (platformType) {
        case PLAT_LOG_LONG:
            this.setSourceRect(0, 224, 128, 32);
            this.setCollision(1.75, 0.45);
            break;

        case PLAT_LOG_MEDIUM:
            this.canTurnIntoCroc = this.parentState.activeExtras.includes(OBJ_CROC);
            this.setSourceRect(0, 192, 96, 32);
            this.setCollision(1.25, 0.45);
            break;

        case PLAT_LOG_SHORT:
            this.setSourceRect(0, 160, 64, 32);
            this.setCollision(0.75, 0.45);
            break;

        case PLAT_TURT:
            this.setSourceRect(96, 192, 32, 32);
            this.setCollision(0.35, 0.45);
            break;
        
        case PLAT_TURT_FLIPPING:
            this.setSourceRect(96, 192, 32, 32);
            this.setCollision(0.35, 0.45);
            break;

        case PLAT_CROC:
            this.canTurnIntoCroc = false;
            this.mirroringEnabled = true;
            this.setCollision(0.75, 0.45, -0.5, 0);
            this.setSourceRect(64, 128, 96, 32);
            break;
        }
    }


    update () {
        // flipping turtles task
        //
        if (this.platformType === PLAT_TURT_FLIPPING) {
            let time = this.time % 150;

            if (time < 60) {
                this.rectSource.x = 96;
            }
            else {
                this.rectSource.x = 128;
            }

            this.visible = !(time >= 90 && time < 120);
        }

        super.update();
    }


    getProgress () {
        if (this._motion.x < 0) {
            return 1.0 - this.getX() / TILES_X;
        }
        else {
            return this.getX() / TILES_X;
        }
    }

    _onLoop () {
        // chance to turn into crocodile
        //
        if (!this.turnIntoCroc && this.canTurnIntoCroc && this.platformType === PLAT_LOG_MEDIUM) {
            const available = !this.parentState.containsHiddenCrocs();

            console.log(`turn croc 1 ${available}`);

            this.turnIntoCroc = available;
        } 
        else if (this.turnIntoCroc) {
            console.log("turn croc 2");

            this.setPlatformType(PLAT_CROC);
            this.turnIntoCroc = false;
        }
        else if (this.platformType === PLAT_CROC) {
            console.log("turn log");

            this.setPlatformType(PLAT_LOG_MEDIUM);
            this.turnIntoCroc = true;
        }
    }


    onCollide (obj) {
        if (this.platformType === PLAT_CROC_JAWS && obj.objType === OBJ_FROG) {
            obj.die();
        }
        else {
            obj.addPos(this._motion.x, this._motion.y);
            
            if (this.visible && obj.objType === OBJ_FROG) {
                obj.travelingOn = this;
                
                // check if the player was pulled out of bounds by this object
                //
                const margin = 0.5;
                
                if (obj.getX() < -margin || obj.getX() > TILES_X - obj.rectSource.width / TILESIZE + margin) {
                    obj.die();
                }
            }
        }
    }
}


class ObjHawk extends Obj {
    outOfBoundsTime = 0;

    constructor (parentState) {
        super(parentState);

        this.objType = OBJ_HAWK;
        this.img = IMG_OBJECTS;
        this.wrapAroundEnabled = false;
        this.collisionEnabled = true;
        this.setSourceRect(128, 224, 64, 32);
        this.setCollision(0.9, 0.1);
    }


    /**
     * respawn at new position
     */
    #respawn () {
        const frog = this.parentState.frog;
        const playerOffsetMax = 2;  // max spawning distance from player
        
        const minX = Math.max(0, frog.getX() - playerOffsetMax - 1);
        const maxX = Math.min(TILES_X, this.parentState.frog.getX() + playerOffsetMax);

        let motion = structuredClone(this._motion);
        let x = minX + Math.random() * (maxX - minX);
        let y = 0;
        
        x = Math.round(x);  // align

        // spawn from above if player is on lower half of screen
        //
        if (frog.getY() >= TILES_Y / 2) {
            y = -1;
            motion.y = copySign(1, motion.y);

            this.rectSource.x = 128;    // sprite facing down
        }
        // spawn from below if player is over halfway up
        //
        else {
            y = TILES_Y;
            motion.y = copySign(-1, motion.y);

            this.rectSource.x = 192;    // sprite facing up
        }

        this.setPos(x, y);  
        this._motion = motion;
        this.outOfBoundsTime = 0;
    }


    update () {
        const respawnRate = 180;

        if (this.outOfBoundsTime > respawnRate) {
            this.#respawn();
        }

        if ((this.getY() < 0 && this._motion.y < 0) || (this.getY() > TILES_Y && this._motion.y > 0)) {
            this.outOfBoundsTime++;
        }

        super.update();
    }


    onCollide (obj) {
        if (obj.objType === OBJ_FROG) {
            obj.die();
        }
    }
}


class ObjFrog extends Obj {
    static spriteRectUp = new Rectangle(0, 0, 32, 32);
    static spriteRectLeft = new Rectangle(32, 0, 32, 32);
    static spriteRectRight = new Rectangle(64, 0, 32, 32);
    static spriteRectDown = new Rectangle(96, 0, 32, 32);

    static respawnTime = 60;
    static leapDuration = 8;

    #leapTime = 0;
    #leapFrom = new Vector2(0, 0);
    #leapTo = new Vector2(0, 0);
    #killed = false;
    #respawning = 0;

    travelingOn = null;     // object that the player is riding on


    constructor (parentState) {
        super(parentState);

        this.wrapAroundEnabled = false;
        this.objType = OBJ_FROG;
        this.setImage(IMG_OBJECTS);
        this.setSourceRect(0, 0, 32, 32);
        this.setCollision(0.25, 0.25);
    }


    isJumping () {
        return this.#leapTime > 0;
    }


    isRespawning () {
        return this.#respawning > 0;
    }


    update (input) {
        // cancel update if respawning
        //
        if (this.isRespawning()) {
            this.#respawning--;
        }


        // wobble
        //
        const minOffset = 0.128;

        if (!this.isJumping()) {
            const rate = 48;
            const time = (this.time / rate) % 2;
            let bumpHeight = 0;

            if (time < 1.0) {
                bumpHeight = (time < 0.8) ? 0 : -0.09375;
            }
            else {
                bumpHeight = (time < 1.8) ? -0.125 : -0.09375;
            }


            this._visualOffset.y = bumpHeight - minOffset;
        }
        else {
            const snap = 0.0675;
            const jumpHeight = lerp(0.0, 0.25, this.#leapTime / ObjFrog.leapDuration);
            this._visualOffset.y = -Math.round(jumpHeight / jumpHeight) * jumpHeight - minOffset;
        }


        // check directional input
        // 4 direction movement only
        //
        let movement = new Vector2(0, 0);

        // console.log(`${input.right.push} ${input.down.push} ${input.left.push} ${input.up.push}`);

        if (input.right.push) {
            movement.x = 1;
        }
        else if (input.down.push) {
            movement.y = 1;
        }
        else if (input.left.push) {
            movement.x = -1;
        }
        else if (input.up.push) {
            movement.y = -1;
        }

        
        // apply jump
        //
        if (!this.isJumping() && !Vector2.equals(movement, Vector2.zero)) {
            this.#jumpTo(this._pos, movement);
        }


        // update jump
        //
        this.#leapTask();

        
        // check current tile
        //
        if (!this.isJumping()) {
            this.#tileCheck();
        }
        
        
        // check if is dead
        //
        if (this.#killed) {
            this.#deathTask();
        }
        

        this.travelingOn = null;
        
        // update base obj
        //
        super.update();
    }


    #tileCheck () {
        const x = this.getX();
        const y = this.getY();
        const tile = this.parentState.levelData.getTileIdAtPos(x, y);

        if (this.travelingOn === null && Tile.tileList[tile].deadly) {     // jumps onto deadly tile like water etc.
            this.die();
        }
        if (tile === Tile.target.id) {     // finish
            this.parentState.levelData.setTile(x, y, Tile.frog.id);
            this.parentState.frogUp();
        }
    }


    #jumpTo (from, offset) {
        let pos = Vector2.add(from, offset);

        const horizontalJump = offset.x !== 0.0;

        // cancel if landing tile is invalid or impassable
        //
        const outOfBounds = horizontalJump && (pos.x < 0 || pos.x >= TILES_X);
        const tile = this.parentState.levelData.getTileIdAtPos(pos.x, pos.y);

        if (outOfBounds || tile === null || !Tile.tileList[tile].passable) {
            return;
        }

        // add the speed of the object the player is riding on
        //
        if (horizontalJump && this.travelingOn !== null) {
            let add = structuredClone(this.travelingOn.getMotion());
            const mult = ObjFrog.leapDuration - 1;

            pos.x += mult * this.travelingOn.getMotion().x;
        }


        this.#leapFrom = this.getPos();
        this.#leapTo = pos;
        this.#leapTime = ObjFrog.leapDuration;


        // change sprite
        //
        if (offset.x < 0) {
            this.rectSource = ObjFrog.spriteRectLeft;
        }
        else if (offset.x > 0) {
            this.rectSource = ObjFrog.spriteRectRight;
        }

        if (offset.y > 0) {
            this.rectSource = ObjFrog.spriteRectDown;
        }
        else if (offset.y < 0) {
            this.rectSource = ObjFrog.spriteRectUp;
        }
    }


    #leapTask () {
        if (this.#leapTime > 0) {
            const fac = 1.0 - this.#leapTime / ObjFrog.leapDuration;
            const pos = Vector2.lerp(this.#leapFrom, this.#leapTo, fac);

            this.setPos(pos.x, pos.y);

            this.#leapTime--;

            if (this.#leapTime === 0) {
                let x = this.#leapTo.x;
                let y = this.#leapTo.y;

                // round position to grid if not jumping on logs
                //
                if (this.travelingOn === null) {
                    x = Math.round(x);
                    y = Math.round(y);
                }

                this.setPos(x, y);
            }
        }
    }


    die () {
        if (!this.isRespawning()) {
            this.#killed = true;
        }
    }


    #deathTask () {
        if (!this.#killed) {
            return;
        }

        this.#respawning = ObjFrog.respawnTime;
        this.#leapTime = 0;
        this.setPos(GameData.spawnPoint.x, GameData.spawnPoint.y);
        this.#killed = false;
        this.parentState.onDeath();
    }
}


class Tile {
    static tileList = [];
    static globalId = 0;

    static stone = new Tile(0, 0);
    static road = new Tile(1, 0);
    static water = new Tile(2, 0, true, true);
    static void = new Tile(3, 0, false);

    static foliageB = new Tile(0, 1, true, true);
    static foliageBR = new Tile(1, 1, true, true);
    static foliageBL = new Tile(2, 1, true, true);
    static foliage = new Tile(3, 1, true, true);

    static foliageT = new Tile(0, 2, true, true);
    static foliageTL = new Tile(1, 2, true, true);
    static foliageTR = new Tile(2, 2, true, true);

    static target = new Tile(0, 3);
    static frog = new Tile(1, 3, true, true);

    rectSource = new Rectangle(0, 0, 0, 0);
    passable = true;
    deadly = false;
    id = 0;

    constructor (tileX, tileY, passable = true, deadly = false) {
        this.rectSource = new Rectangle(tileX * TILESIZE, tileY * TILESIZE, TILESIZE, TILESIZE);
        this.id = Tile.globalId++;
        this.passable = passable;
        this.deadly = deadly;

        Tile.tileList = Array.prototype.concat(Tile.tileList, [ this ]);
    }

}


class LevelData {
    /**
     * array containing level data for defined levels
     */
    static levels = [];

    /**
     * tilemap array containing tile ids
     */
    tiles = [];


    /**
     * load level datas
     */
    static load () {
        let level1 = new LevelData();
        
        level1.tiles = Array.prototype.concat(
            /* padding */
            createArray(15 * 3, Tile.void.id),
            /* finish */
            createArray(15, Tile.foliageT.id),
            [
                Tile.foliageTL.id, Tile.foliageB.id, Tile.foliageTR.id, Tile.foliageTL.id, Tile.foliageB.id, Tile.foliageTR.id, Tile.foliageTL.id, Tile.foliageB.id, Tile.foliageTR.id, Tile.foliageTL.id, Tile.foliageB.id, Tile.foliageTR.id, Tile.foliageTL.id, Tile.foliageB.id, Tile.foliageTR.id,
                Tile.foliageBR.id, Tile.target.id, Tile.foliageBL.id, Tile.foliageBR.id, Tile.target.id, Tile.foliageBL.id, Tile.foliageBR.id, Tile.target.id, Tile.foliageBL.id, Tile.foliageBR.id, Tile.target.id, Tile.foliageBL.id, Tile.foliageBR.id, Tile.target.id, Tile.foliageBL.id,
            ],
            /* water */
            createArray(15 * 5, Tile.water.id),
            /* middle pavement */
            createArray(15, Tile.stone.id),
            /* road */
            createArray(15 * 5, Tile.road.id),
            /* start pavement */
            createArray(15 * 2, Tile.stone.id),
            /* padding */
            createArray(15, Tile.void.id),
        );


        LevelData.levels = [
            level1
        ];
    }


    /**
     * 
     * @returns copy of this instance
     */
    copy () {
        let data = new LevelData();

        data.tiles = this.tiles.slice();

        return data;
    }


    /**
     * Gets tile id at given x, y position
     * @param {Number} x 
     * @param {Number} y 
     * @returns tile id, or null if no tile was found
     */
    getTileIdAtPos (x, y) {
        let index = Math.floor(x) + Math.floor(y) * TILES_X;

        if (index < 0 || index >= this.tiles.length) {
            return null;
        }
        else {
            return this.tiles[index];
        }
    }


    /**
     * set tile
     * @param {Number} x 
     * @param {Number} y 
     * @param {Number} id 
     */
    setTile (x, y, id) {
        let index = Math.floor(x) + Math.floor(y) * TILES_X;

        if (index < 0 || index >= this.tiles.length) {
            console.error(`Cannot set tile at x:${x}, y:${y}, index:${index}`);
        }
        else {
            this.tiles[index] = id;
        }
    }
}

LevelData.load();