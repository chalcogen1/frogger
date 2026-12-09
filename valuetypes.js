"use strict";

// custom types
//
class Vector2 {
    x = 0;
    y = 0;

    constructor (x, y) {
        this.x = x;
        this.y = y;
    }

    static one = new Vector2(1.0, 1.0);
    static zero = new Vector2(0.0, 0.0);


    static equals (vec1, vec2) {
        return vec1.x === vec2.x && vec1.y === vec2.y;
    }


    static add (vec1, vec2) {
        let result = new Vector2(vec1.x + vec2.x, vec1.y + vec2.y);

        return result;
    }


    static sub (vec1, vec2) {
        let result = new Vector2(vec1.x - vec2.x, vec1.y - vec2.y);

        return result;
    }


    static difference (vec1, vec2) {
        let result = new Vector2(Math.abs(vec1.x - vec2.x), Math.abs(vec1.y - vec2.y));

        return result;
    }


    static mult (vec1, vec2) {
        let result = new Vector2(vec1.x * vec2.x, vec1.y * vec2.y);

        return result;
    }


    static div (vec1, vec2) {
        let result = new Vector2(vec1.x / vec2.x, vec1.y / vec2.y);

        return result;
    }


    static lerp (from, to, fac) {
        let result = new Vector2(from.x + (to.x - from.x) * fac, from.y + (to.y - from.y) * fac);
        
        return result;
    }
}


class Rectangle {
    x = 0;
    y = 0;
    width = 0;
    height = 0;

    constructor (x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }


    /**
     * 
     * @returns center point of Rectangle
     */
    getCenter () {
        return new Vector2((x + width) * 0.5, (y + height) * 0.5);
    }


    /**
     * move Rectangle position by value
     * @param {Number} x 
     * @param {Number} y 
     * @returns 
     */
    translate (x, y) {
        return new Rectangle(this.x + x, this.y + y, this.width, this.height);
    }


    right () {
        return this.x + this.width;
    }


    left () {
        return this.x;
    }


    top () {
        return this.y;
    }


    bottom () {
        return this.y + this.height;
    }


    /**
     * check if two rectangles touch
     * @param {Rectangle} rect1 
     * @param {Rectangle} rect2 
     * @returns 
     */
    static isIntersect (rect1, rect2) {
        return rect2.left() < rect1.right() && rect1.left() < rect2.right() && rect2.top() < rect1.bottom() && rect1.top() < rect2.bottom();
    }
}