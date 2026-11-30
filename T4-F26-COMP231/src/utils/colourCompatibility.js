import { COLOURS } from "../constants/colours";

// US22 - TSK1: Colour compatibility rules
// Based on docs/design/US22/us22-colour-compatibility-matrix.png

const incompatibleColours ={
    White: [],
    Black: [],
    Grey: [],
    Charcoal: [],
    Beige: [],
    Tan: [],
    Brown: ['Multicolour'],
    Olive: ['Multicolour'],
    Green: [
        'Blue', 'Light Blue', 'Red', 'Burgundy',
        'Purple', 'Yellow', 'Orange', 'Multicolour'
    ],
    Navy: ['Multicolour'],
    Blue: [
        'Green', 'Red', 'Burgundy', 'Pink', 'Purple', 'Multicolour'
    ],
    'Light Blue': ['Green', 'Multicolour'],
    Red: [
        'Green', 'Blue', 'Purple', 'Orange',
        'Yellow', 'Multicolour'
    ],
    Burgundy: [
        'Green', 'Blue', 'Orange', 'Yellow', 'Multicolour'
    ],
    Pink: [
        'Blue', 'Orange', 'Yellow', 'Multicolour'
    ],
    Purple: [
        'Green', 'Blue', 'Red', 'Orange', 'Multicolour'
    ],
    Orange: [
        'Green', 'Red', 'Burgundy', 'Pink', 'Purple', 'Yellow', 'Multicolour'
    ],
    Yellow: [
        'Green', 'Red', 'Burgundy', 'Pink', 'Orange', 'Multicolour'
    ],
    Multicolour: [
        'Brown', 'Olive', 'Green', 'Navy',
        'Blue', 'Light Blue', 'Red', 'Burgundy',
        'Pink', 'Purple', 'Orange', 'Yellow', 'Multicolour'
    ],
};

// Check whether two colours are compatible
export const areColoursCompatible = (colour1, colour2) => {

    if (!COLOURS.includes(colour1) || !COLOURS.includes(colour2)) {
        return false;
    }

    return !incompatibleColours[colour1].includes(colour2)
        && !incompatibleColours[colour2].includes(colour1);
};

// Check all colour combinations in an outfit
export const isOutfitColourCompatible = (outfit) => {

    const items = Object.values(outfit).filter(item => item != null);

    for (let i = 0; i < items.length; i++) {
        for (let j = i +1; j < items.length; j++) {
            if (!areColoursCompatible(
                items[i].colour,
                items[j].colour
            )) {
                return false;
            }
        }
    }
    return true;
};

