// US67 - TSK02 - Sort items by fit filter
//
// Filter wardrobe items based on the selected fit.
// Supported fits: Slim, Regular, and Loose.

export function filterItemsByFit(items, selectedFit) {
    
    // Return all items when no fit filter is selected
    if (!selectedFit || selectedFit.toLowerCase() === 'all') {
        return items;
    }

    // Return only items matching the selected fit
    return items.filter(item =>
        item.fit?.trim().toLowerCase() ===
        selectedFit.trim().toLowerCase()
    );
}