import riyadhExterior from '../assets/images/riyadh_hotel_exterior_1796527335237.jpg';
import deluxeKingSuite from '../assets/images/deluxe_king_suite_1796527335252.jpg';
import servicedLiving from '../assets/images/serviced_residence_living_1796527335564.jpg';
import desertChalet from '../assets/images/desert_chalet_villa_1796527336311.jpg';

export const IMAGE_ASSETS: Record<string, string> = {
  riyadh_exterior: riyadhExterior,
  deluxe_king: deluxeKingSuite,
  serviced_living: servicedLiving,
  desert_chalet: desertChalet,
};

export function resolveImage(key: string): string {
  return IMAGE_ASSETS[key] ?? riyadhExterior;
}
