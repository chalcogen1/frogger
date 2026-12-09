"use strict";

// helpful functions
//

/**
 * Create array of set length filled with a set value
 * @param {*} length 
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
 * @param {*} a 
 * @param {*} b 
 */
function lerp (from, to, fac) {
    return from + (to - from) * fac;
}


/**
 * 
 * @param {*} value 
 * @param {*} div 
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