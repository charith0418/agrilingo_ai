export type ImageAsset = number;

export const images = {
  loginHero: require('../../assets/images/farmer/login-hero.jpg'),
  registerHero: require('../../assets/images/farmer/register-hero.jpg'),
  farmerAvatar: require('../../assets/images/farmer/farmer-avatar.jpg'),
  farmerRobot: require('../../assets/images/farmer/farmer-robot.jpg'),
  robotAvatar: require('../../assets/images/farmer/robot-avatar.jpg'),
  fertilizerBanner: require('../../assets/images/farmer/fertilizer-banner.jpg'),
  fertilizerBags: require('../../assets/images/farmer/fertilizer-bags.jpg'),
} as const satisfies Record<string, ImageAsset>;

export const SAMPLE_REPORT_IMAGES: Readonly<Record<string, ImageAsset | undefined>> = {
  'report-001': require('../../assets/images/farmer/leaf-blight.jpg'),
  'report-002': require('../../assets/images/farmer/leaf-streak.jpg'),
  'report-003': require('../../assets/images/farmer/leaf-spot.jpg'),
};
