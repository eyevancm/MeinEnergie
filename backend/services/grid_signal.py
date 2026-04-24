GREEN_MAX_GCO2 = 80
GREEN_MAX_PRICE = 30
RED_MIN_GCO2 = 150
RED_MIN_PRICE = 80


def compute_signal(gco2: float, price: float) -> str:
    if gco2 < GREEN_MAX_GCO2 and price < GREEN_MAX_PRICE:
        return "green"
    if gco2 > RED_MIN_GCO2 or price > RED_MIN_PRICE:
        return "red"
    return "amber"
