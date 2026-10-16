
/*
    HOW IT WORKS:
    placeholder "{{%%PLACEHOLDER%%}}" is replaced by the value taken from the key's value in the js object file (of json format).
    the whole html page (with placeholders) should be passed as a string into the first parameter and returns a changed string, with all placeholders changed.
*/
module.exports = function replaceDevices(htmlTemplate, jsObject) {
    let newHtml = htmlTemplate.replace("{{%%ID%%}}", (jsObject.id));
    newHtml = newHtml.replace("{{%%TYPE%%}}", jsObject.type);
    newHtml = newHtml.replace("{{%%BRAND%%}}", jsObject.brand);
    newHtml = newHtml.replace("{{%%DESCRIPTION%%}}", jsObject.description);
    newHtml = newHtml.replace("{{%%IS_DAMAGED%%}}", jsObject.is_damaged);
    newHtml = newHtml.replace("{{%%CONDITION%%}}", jsObject.condition);
    newHtml = newHtml.replace("{{%%IMAGE%%}}", jsObject.image);
    return newHtml;
}


module.exports = function replaceClothes(htmlTemplate, jsObject) {
    let newHtml = htmlTemplate.replace("{{%%ID%%}}", jsObject.id);
    newHtml = newHtml.replace("{{%%TYPE%%}}", jsObject.type);
    newHtml = newHtml.replace("{{%%COLOUR%%}}", jsObject.colour);
    newHtml = newHtml.replace("{{%%BRAND%%}}", jsObject.brand);
    newHtml = newHtml.replace("{{%%DESCRIPTION%%}}", jsObject.description);
    newHtml = newHtml.replace("{{%%IS_DAMAGED%%}}", jsObject.is_damaged);
    newHtml = newHtml.replace("{{%%CONDITION%%}}", jsObject.condition);
    newHtml = newHtml.replace("{{%%IMAGE%%}}", jsObject.image);
    return newHtml;
}
