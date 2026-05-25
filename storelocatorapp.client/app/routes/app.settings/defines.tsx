import { FilterType } from './filters';


export interface ActionDataType {
  errors: {[key: string]: string};
  settings: SettingsType | false;
  filter?: FilterType;
  deletedFilterId?: number;
  confirmationUrl?: string;
}

export interface SettingsType {
  lang: string,
  filters: Array<FilterType>,
}

export const defaultSettings = {
  lang: "de",
  filters: [],
}

export const initFilters:Array<FilterType> = [];

export const tabs = [
  {
    id: 'display',
    content: 'Display',
    accessibilityLabel: 'Display',
    panelID: 'panel-display',
  },
  {
    id: 'search-filters',
    content: 'Search Filters',
    panelID: 'panel-search-filters',
  },
  {
    id: 'plans',
    content: 'Plans',
    panelID: 'panel-plans',
  },
  {
    id: 'install',
    content: 'Installation',
    panelID: 'panel-install',
  },
];

export const languageList = [
  { label: 'English', value: 'en' }
];

export const languageCodeToName = {
  'en': 'English'
};

export const languageNameToCode = {
  'English': 'en'
};