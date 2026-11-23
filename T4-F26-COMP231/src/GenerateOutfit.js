import sampleItems from './api/sampleItems';

const generateOutfit = (user, requestedStyle) => {
    let outfit = {};
    let tops = [];
    let bottoms = [];
    let shoes = [];
    let accs = [];

    sampleItems.forEach(item => {
        if (item.userId == user && item.style == requestedStyle) {
            if (item.category == 'Top') {
                tops.push(item);
            } else if (item.category == 'Bottom') {
                bottoms.push(item);
            } else if (item.category == 'Footwear') {
                shoes.push(item);
            } else {
                accs.push(item);
            }
        }
    });
    
    outfit = {
        Top: tops[Math.floor(Math.random() * tops.length)],
        Bottom: bottoms[Math.floor(Math.random() * bottoms.length)],
        Accessory: accs[Math.floor(Math.random() * accs.length)],
        Footwear: shoes[Math.floor(Math.random() * shoes.length)]
    };

    return outfit;
}

export default generateOutfit;