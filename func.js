"use strict";

// helpful functions
//

/**
 * Create array of set length filled with a set value
 * @param {Number} length 
 * @param {*} element 
 */
function createArray (length, value) {
    let array = [ value ];

    array.length = length;

    for (let i = 1; i < length; i++) {
        array[i] = value;
    }

    return array;
}


/**
 * interpolate
 * @param {Number} a 
 * @param {Number} b 
 */
function lerp (from, to, fac) {
    return from + (to - from) * fac;
}


/**
 * clamp value
 * @param {Number} value 
 * @param {Number} min 
 * @param {Number} max 
 * @returns 
 */
function clamp (value, min, max) {
    return Math.max(Math.min(value, max), min);
}


/**
 * 
 * @param {Number} value 
 * @param {Number} div 
 * @returns 
 */
function mod (value, div) {
    let r = value % div;

    return (r < 0) ? r + div : r;
}


/**
 * copy sign to a value
 * @param {Number} sign 
 * @param {Number} value 
 */
function copySign (sign, value) {
    if (sign < 0) {
        return (value < 0) ? value : -value;
    }
    else {
        return (value < 0) ? -value : value;
    }
}