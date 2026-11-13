let current = '';

export const setGrade = (key: string) => {
  current = key;
};

export const getGrade = () => current;

export const GRADE_TARGETS = '.mx-hud, .mx-hud-dock, .mx-hud-list, #hero-stage';
