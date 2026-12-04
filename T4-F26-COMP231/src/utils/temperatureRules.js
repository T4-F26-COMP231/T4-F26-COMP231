/**
 * US35 TSK02 – Determines whether an additional warm layer is recommended
 * when the temperature is below 5°C. Missing or invalid temperature values
 * do not trigger the recommendation.
 */

export const requiresWarmLayer = (temperatureC) => {
    return Number.isFinite(temperatureC) && temperatureC < 5;
}