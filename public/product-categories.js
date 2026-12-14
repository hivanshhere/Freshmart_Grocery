const ProductCategories = (() => {
    const keywords = {
        Fruits: /\b(apples?|bananas?|oranges?|mango(?:es|s)?|grapes?|watermelons?|melons?|pineapples?|(?:straw|blue|black|rasp)?berr(?:y|ies)|fruits?|kiwis?|papayas?)\b/i,
        Vegetables: /\b(vegetables?|tomato(?:es|s)?|potato(?:es|s)?|onions?|carrots?|cabbages?|spinach|broccoli|cauliflowers?|peas|beans?|capsicums?|lettuces?)\b/i,
        Dairy: /\b(milk|curd|paneer|cheese|butter|cream|yog(?:h)?urt|ghee|dairy)\b/i,
        "Grains & Pulses": /\b(rice|basmati|wheat|atta|maida|flour|oats?|millets?|grains?|pulses?|d(?:a|aa|ha)l|lentils?|chickpeas?|chana|rajma|moong|masoor|urad|toor|poha|sooji|rava)\b/i,
        "Spices & Seasonings": /\b(spices?|seasonings?|masalas?|turmeric|cumin|pepper|chilli|chili|cinnamon|cardamom|cloves?|haldi|jeera)\b/i,
        "Pantry Staples": /\b(cooking oil|mustard oil|sunflower oil|oil|sugar|salt|jaggery|vinegar|sauces?|jams?|honey)\b/i,
        Bakery: /\b(breads?|buns?|pav|cakes?|pastr(?:y|ies)|croissants?)\b/i,
        Snacks: /\b(chips?|biscuits?|cookies?|namkeen|snacks?|chocolates?|crackers?|popcorn|wafers?)\b/i,
        Beverages: /\b(juices?|drinks?|tea|coffee|soda|water|beverages?|cola|shakes?)\b/i
    };
    const names = Object.freeze([...Object.keys(keywords), "Other"]);

    function resolve(product) {
        const category = String(product.category || "").trim();
        if (names.includes(category)) return category;

        for (const text of [product.name || "", product.description || ""]) {
            const match = Object.entries(keywords).find(([, pattern]) => pattern.test(text));
            if (match) return match[0];
        }
        return "Other";
    }

    return { names, resolve };
})();

if (typeof module !== "undefined") module.exports = ProductCategories;
