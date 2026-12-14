import alienCoreHunterArt from '../assets/images/alien_core_hunter_art_1797174225038.jpg';
import earth2150Surface from '../assets/images/earth_2150_surface_1797174224076.jpg';
import hangarDreadnoughtArt from '../assets/images/hangar_dreadnought_art_1797174226552.jpg';
import hangarInterceptorArt from '../assets/images/hangar_interceptor_art_1797174224651.jpg';
import hullArmorTexture from '../assets/images/hull_armor_texture_1797174224927.jpg';
import spaceNebulaSkybox from '../assets/images/space_nebula_skybox_1797174224009.jpg';

/**
 * Central manifest of visual design assets.
 * Client-side only — never import into server.ts.
 */
export const NANO_BANANA_ASSETS = {
  spaceNebulaSkybox,
  earth2150Surface,
  hullArmorTexture,
  hangarInterceptorArt,
  hangarDreadnoughtArt,
  alienCoreHunterArt,
} as const;
