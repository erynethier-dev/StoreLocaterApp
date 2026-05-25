import {useState, useEffect, useCallback} from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { getSessionToken } from '@shopify/app-bridge/utilities';
import { useFetcher, useLoaderData, useActionData, useNavigation, useSubmit, redirect } from "@remix-run/react";
import {
  Page,
  Layout,
  BlockStack,
  Box,
  Button,
  Tabs,
  Card,
  Listbox,
  Icon,
  InlineStack,
  Text,
  Divider,
  Bleed,
  PageActions,
  TextField,
  IndexTable,
  IndexFilters,
  IndexFiltersMode,
  useSetIndexFiltersMode,
  useIndexResourceState,
  ChoiceList,
  RangeSlider,
  Badge,
  useBreakpoints,
  IndexFiltersProps, 
  TabProps,
  Thumbnail,
  EmptySearchResult,
  Grid,
  Tooltip,
  Modal as PolarisModal,
  Frame,
} from "@shopify/polaris";

import {
  DeleteIcon,
  ExportIcon,
  ImportIcon,
  PlusCircleIcon,
  VariantIcon,
  FileIcon,
  PlusIcon,
} from "@shopify/polaris-icons";

import { useNavigate } from '@remix-run/react';
import {Modal, TitleBar, useAppBridge} from '@shopify/app-bridge-react';
import { authenticate } from "../../shopify.server";
import { Redirect } from '@shopify/app-bridge/actions';

import { Skeleton } from './skeleton';

import { locations as defaultLocations, defaultSettings, ActionDataType, SettingsType } from "./defines";
import { CheckListPop } from 'app/components/CheckListPop';

import { formateDate, renderMarker, renderSource, isArrayIncluded } from 'app/components/Functions';
import { UploadBlock } from './upload';

import { LoadingScreen } from 'app/components/LoadingScreen';
import { clear } from 'console';
import { defaultMarkerSettings } from "./defines";

export async function action({ request, params }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const { shop } = session;
  
  const authHeader = request.headers.get("authorization");
  const headers = {
    'Authorization': `${authHeader}`,
    'Content-Type': 'application/json'
  };

  const formData = await request.formData();
  const data = {
    shop,
  };
  
  for (const [key, value] of formData.entries()) {
    data[key] = value;
  }

  const defaultResponse:ActionDataType = {
    errors: {},
    locations: defaultLocations,
    action: data.actionType || 'update',
  };

  const errors = undefined; // get action errors

  if (errors) {
    return Response.json({...defaultResponse, errors}, { status: 422 });
  }

  if (data.actionType === 'delete') {
    const response = await fetch(`${process.env.API_DOMAIN}/api/Locations/${data.locationId}`, {
      method: 'DELETE',
      headers
    });

    if (!response.ok) {
      const errorData = await response.json();
      return Response.json({
        ...defaultResponse, 
        errors: errorData,
        action: 'delete'
      }, { status: response.status });
    }

    return Response.json({ 
      ...defaultResponse, 
      action: 'delete',
      message: `Location deleted successfully`
    });
  } 
  else if (data.actionType === 'bulkDelete') {
    const locationIds = JSON.parse(data.locationIds);
    
    const deletePromises = locationIds.map(id => 
      fetch(`${process.env.API_DOMAIN}/api/Locations/${id}`, {
        method: 'DELETE',
        headers
      })
    );
    
    try {
      await Promise.all(deletePromises);
      return Response.json({
        ...defaultResponse,
        action: 'bulkDelete',
        message: `${locationIds.length} locations deleted successfully`
      });
    } catch (error) {
      return Response.json({
        ...defaultResponse,
        errors: { _app: 'Failed to delete some locations' },
        action: 'bulkDelete'
      }, { status: 500 });
    }
  }
  else if (data.actionType === 'export') {
    const locationIds = JSON.parse(data.locationIds);
    
    try {
      const response = await fetch(`${process.env.API_DOMAIN}/api/Locations/Export`, {
        method: 'POST',
        headers,
        body: JSON.stringify(locationIds)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        return Response.json({
          ...defaultResponse,
          errors: errorData,
          action: 'export'
        }, { status: response.status });
      }
      
      const csvData = await response.text();
      
      return Response.json({
        ...defaultResponse,
        action: 'export',
        csvData,
        message: 'Locations exported successfully'
      });
    } catch (error) {
      return Response.json({
        ...defaultResponse,
        errors: { _app: 'Failed to export locations' },
        action: 'export'
      }, { status: 500 });
    }
  }
  else if (data.actionType === 'import') {
    try {
      const uploadedFile = data.file;

      if (!uploadedFile) {
        return Response.json({
          ...defaultResponse,
          errors: { _app: 'No file uploaded' },
          action: 'import'
        }, { status: 400 });
      }

      const formData = new FormData();
      formData.append('file', uploadedFile);
      
      const importHeaders = {
        'Authorization': headers['Authorization']
      };
      
      const response = await fetch(`${process.env.API_DOMAIN}/api/Locations/Import`, {
        method: 'POST',
        headers: importHeaders,
        body: formData
      });

      if (!response) {
        const errorData = await response.json();
        return Response.json({
          ...defaultResponse,
          errors: errorData,
          action: 'import'
        }, { status: response.status });
      }
      
      const importResult = await response.json();
      
      return Response.json({
        ...defaultResponse,
        action: 'import',
        importResult,
        message: `${importResult.message}`
      });
    } catch (error) {
      console.error('Import error:', error);
      return Response.json({
        ...defaultResponse,
        errors: { _app: 'Failed to import locations: ' + error.message },
        action: 'import'
      }, { status: 500 });
    }
  }
  else if (data.actionType === 'updateVisibility') {
    const locationIds = JSON.parse(data.locationIds);
    const isVisible = data.isVisible === 'true';
    
    const updatePromises = locationIds.map(async id => {
      try {
        const getResponse = await fetch(`${process.env.API_DOMAIN}/api/Locations/${id}`, {
          headers
        });
        
        if (!getResponse.ok) {
          console.error(`Failed to fetch location ${id}`);
          return null;
        }
        
        const locationData = await getResponse.json();
        
        const updateResponse = await fetch(`${process.env.API_DOMAIN}/api/Locations`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            ...locationData,
            visible: isVisible
          })
        });
        
        if (!updateResponse.ok) {
          console.error(`Failed to update location ${id}`);
          return null;
        }
        
        return updateResponse;
      } catch (error) {
        console.error(`Error updating location ${id}:`, error);
        return null;
      }
    });
    
    try {
      const results = await Promise.all(updatePromises);
      const successCount = results.filter(result => result !== null).length;
      
      if (successCount === 0) {
        return Response.json({
          ...defaultResponse,
          errors: { _app: 'Failed to update visibility for all locations' },
          action: 'updateVisibility'
        }, { status: 500 });
      }
      
      return Response.json({
        ...defaultResponse,
        action: 'updateVisibility',
        message: `Visibility updated for ${successCount} locations`
      });
    } catch (error) {
      return Response.json({
        ...defaultResponse,
        errors: { _app: 'Failed to update visibility for some locations' },
        action: 'updateVisibility'
      }, { status: 500 });
    }
  }
  else if (data.actionType === 'addTags') {
    const locationIds = JSON.parse(data.locationIds);
    const tagToAdd = data.tags;
    
    const updatePromises = locationIds.map(async id => {
      try {
        const getResponse = await fetch(`${process.env.API_DOMAIN}/api/Locations/${id}`, {
          headers
        });
        
        if (!getResponse.ok) {
          console.error(`Failed to fetch location ${id}`);
          return null;
        }
        
        const locationData = await getResponse.json();
        
        let updatedTags = Array.isArray(locationData.tags) ? [...locationData.tags] : [];
        
        if (!updatedTags.includes(tagToAdd)) {
          updatedTags.push(tagToAdd);
        }
        
        const updateResponse = await fetch(`${process.env.API_DOMAIN}/api/Locations`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            ...locationData,
            tags: updatedTags
          })
        });
        
        if (!updateResponse.ok) {
          console.error(`Failed to update location ${id}`);
          return null;
        }
        
        return updateResponse;
      } catch (error) {
        console.error(`Error updating location ${id}:`, error);
        return null;
      }
    });
    
    try {
      const results = await Promise.all(updatePromises);
      const successCount = results.filter(result => result !== null).length;
      
      if (successCount === 0) {
        return Response.json({
          ...defaultResponse,
          errors: { _app: 'Failed to add tags to all locations' },
          action: 'addTags'
        }, { status: 500 });
      }
      
      return Response.json({
        ...defaultResponse,
        action: 'addTags',
        message: `Tag "${tagToAdd}" added to ${successCount} locations`
      });
    } catch (error) {
      return Response.json({
        ...defaultResponse,
        errors: { _app: 'Failed to add tags to some locations' },
        action: 'addTags'
      }, { status: 500 });
    }
  }
  
  return Response.json({ ...defaultResponse });
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const {admin, session} = await authenticate.admin(request);
  const {shop, accessToken} = session;
  
  const authHeader = request.headers.get("authorization");
  const headers = {
    'Authorization': `${authHeader}`,
    'Content-Type': 'application/json'
  }
  
  // First, get available tags from SearchFilters
  let availableTags = [];
  try {
    const tagsResponse = await fetch(`${process.env.API_DOMAIN}/api/AppSettings/SearchFilters`, {
      headers
    });
    if (tagsResponse.ok) {
      const responseText = await tagsResponse.text();
      if (responseText && responseText.trim() !== '' && !responseText.includes('App not found')) {
        const tagsData = JSON.parse(responseText);
        availableTags = tagsData.map(tag => tag.tag);
      }
    }
  } catch (error) {
    console.error('Failed to fetch tags:', error);
  }

  // Fetch subscription data for plan information
  let currentPlan = 'basic';
  let planLimits = { maxLocations: 10 };
  let bulkImport = false;
  
  try {
    const subscriptionResponse = await fetch(`${process.env.API_DOMAIN}/api/Subscription`, {
      headers
    });
    
    if (subscriptionResponse.ok) {
      const subscriptionData = await subscriptionResponse.json();
      if (subscriptionData && subscriptionData.plan) {
        currentPlan = subscriptionData.plan.planName.toLowerCase();
        planLimits = { maxLocations: subscriptionData.plan.maxLocations };
        bulkImport = subscriptionData.plan.bulkImport;
        // Set maxLocations to 0 for unlimited plans
        if (currentPlan === 'business plus') {
          planLimits.maxLocations = 0; // 0 means unlimited
        }
      }
    }
  } catch (error) {
    console.error('Failed to fetch subscription data:', error);
  }
  
  const response = await fetch(`${process.env.API_DOMAIN}/api/Locations`, {
    headers
  });
  let locations = [];
  if (response && response.ok) {
    const responseText = await response.text();
    if (responseText && responseText.trim() !== '' && !responseText.includes('App not found')) {
      locations = JSON.parse(responseText);
    }
    
    // Check and update locations with null markers and invalid tags
    const locationsToUpdate = [];
    
    locations.forEach(location => {
      let needsUpdate = false;
      let updatedLocation = { ...location };
      
      // Check for null markers
      const marker = location.marker;
      const isNullMarker = !marker || 
        (marker.custom === null && 
         marker.preset === null && 
         (!marker.width || marker.width === "") && 
         (!marker.height || marker.height === "") && 
         (!marker.color || marker.color === ""));
      
      if (isNullMarker) {
        updatedLocation.marker = { ...defaultMarkerSettings };
        needsUpdate = true;
      }
      
      // Check for invalid tags
      const originalTags = location.tags || [];
      const cleanedTags = originalTags.filter(tag => availableTags.includes(tag));
      
      if (originalTags.length !== cleanedTags.length) {
        updatedLocation.tags = cleanedTags;
        needsUpdate = true;
      }
      
      if (needsUpdate) {
        // Update the location object in the locations array
        const index = locations.findIndex(loc => loc.id === location.id);
        if (index !== -1) {
          locations[index] = updatedLocation;
        }
        locationsToUpdate.push(updatedLocation);
      }
    });
    
    // Update backend for locations that need updates
    if (locationsToUpdate.length > 0) {
      const updatePromises = locationsToUpdate.map(async (location) => {
        try {
          const updateResponse = await fetch(`${process.env.API_DOMAIN}/api/Locations`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(location)
          });
          
          if (updateResponse.ok) {
            console.log(`Updated location ${location.id} (marker and/or tags)`);
            return await updateResponse.json();
          } else {
            console.error(`Failed to update location ${location.id}`);
            return location;
          }
        } catch (error) {
          console.error(`Error updating location ${location.id}:`, error);
          return location;
        }
      });
      
      // Wait for all updates to complete
      const updatedLocations = await Promise.all(updatePromises);
      
      // Replace the updated locations in the main array
      updatedLocations.forEach(updatedLocation => {
        const index = locations.findIndex(loc => loc.id === updatedLocation.id);
        if (index !== -1) {
          locations[index] = updatedLocation;
        }
      });
    }
  }

  const settingsResponse = await fetch(`${process.env.API_DOMAIN}/api/Settings`, {
    headers
  });

  let settings = defaultSettings;
  if (settingsResponse.ok) {
    try {
      const responseText = await settingsResponse.text();
      if (responseText && responseText.trim() !== '' && !responseText.includes('App not found')) {
        settings = JSON.parse(responseText);
      }
    } catch (e) {
      console.error("Error parsing settings:", e);
    }
  }

  const currentLocationsCount = Array.isArray(locations) ? locations.length : 0;

  return Response.json({ 
    locations, 
    settings, 
    availableTags, 
    currentPlan, 
    planLimits, 
    bulkImport,
    currentLocationsCount,
    shop: shop
  });
};


//////////////////////////////////////////////////////////////////////////////////

function generateCsvTemplate() {
  const headers = [
    'LocationName', 'Address1', 'Address2', 'City', 'State', 'Zipcode', 
    'PhoneNumber', 'Website', 'Sunday_Hours', 'Monday_Hours', 'Tuesday_Hours', 
    'Wednesday_Hours', 'Thursday_Hours', 'Friday_Hours', 'Saturday_Hours'
  ];
  
  const csvContent = headers.join(',') + '\n' + 
    'Example Store,123 Main St,Suite 100,Denver,CO,80202,(303) 123-4567,www.example.com,Closed,9:00-17:00,9:00-17:00,9:00-17:00,9:00-17:00,9:00-17:00,Closed';
  
  return csvContent;
}

function downloadCsvTemplate() {
  const csvContent = generateCsvTemplate();
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'store-locations-template.csv';
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

function downloadExportedLocations(csvData) {
  const blob = new Blob([csvData], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'locations-export.csv';
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

function disambiguateLabel(key: string, value: string | any[]): string {
  switch (key) {
    case 'source':
      return (value as string[]).join(', ');
    case 'visibility':
      return (value as string) + ' Only';
    case 'tag':
      return (value as string[]).join(', ');
    case 'query':
      return 'Search for: ' + value;
    default:
      return value as string;
  }
}

function isEmpty(value: string | string[]): boolean {
  if (Array.isArray(value)) {
    return value.length === 0;
  } else {
    return value === '' || value == null;
  }
}

export default function Index() {

  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const errors = actionData ? actionData.errors : {};
  const actionType = actionData ? actionData.action : '';
  const navigate = useNavigate();

  const availableTags = loaderData.availableTags || [];
  const { currentPlan = 'basic', planLimits = { maxLocations: 10 }, bulkImport = false, currentLocationsCount = 0, shop } = loaderData;

  const isPlanLimitExceeded = () => {
    if (!currentPlan || !planLimits || localLocationsCount === undefined) {
      return false;
    }
    
    if (currentPlan === 'business plus' || planLimits.maxLocations === 0) {
      return false;
    }
    
    return localLocationsCount >= planLimits.maxLocations;
  };

  const shouldShowImport = () => {
    return bulkImport;
  };

  const [isLoaded, setIsLoaded] = useState(false);
  const [locations, setLocations] = useState([]);
  const [localLocationsCount, setLocalLocationsCount] = useState(0);
  const [page ,setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);
  const [queryValue, setQueryValue] = useState('');
  const [sortDirection, setSortDirection] = useState('asc');
  const [sortColumn, setSortColumn] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [locationToDelete, setLocationToDelete] = useState(null);

  const [sourceFilter, setSourceFilter] = useState<string[] | undefined>(
    undefined,
  );
  const [visibilityFilter, setVisibilityFilter] = useState<string[] | undefined>(
    undefined,
  );
  const [tagFilter, setTagFilter] = useState<string[] | undefined>(
    undefined,
  );

  const filteredLocations = [...locations].filter((row, index) => {
    let isApplicable = true;
    if (queryValue != '') {
      const str = JSON.stringify(Object.values(row));
      isApplicable = isApplicable && (str.toLowerCase().indexOf(queryValue.toLowerCase()) != -1);
    }

    if (sourceFilter && sourceFilter.length > 0) {
      isApplicable = isApplicable && (sourceFilter.includes(row.source));
    }

    if (visibilityFilter && visibilityFilter.length > 0) {
      isApplicable = isApplicable && (row.visible == ((visibilityFilter.includes('Visible') ? true : false)));
    }

    if (tagFilter && tagFilter.length > 0) {
      isApplicable = isApplicable && isArrayIncluded(row.tags, tagFilter);
    }

    return isApplicable;
  });

  const columnMapper = {
    '1': 'location',
    '2': 'source',
    '5': 'visible',
    '6': 'added',
    '7': 'updated',
  }
  const maxPage = Math.floor((filteredLocations.length - 1) / perPage) + 1;
  const sortedLocations = [...filteredLocations].sort((a, b) => {
    const column = columnMapper[sortColumn];
    const directionLabels = {
      '1': 'descending',
      '2': 'descending',
      '4': 'ascending',
      '5': 'ascending',
      '6': 'ascending',
    };
    if (column) {
      if (a[column] < b[column]) {
        return sortDirection === directionLabels[sortColumn] ? -1 : 1;
      }
      if (a[column] > b[column]) {
        return sortDirection === directionLabels[sortColumn] ? 1 : -1;
      }
    }
    return 0;
  });
  const pagedLocations = sortedLocations.slice(page * perPage, Math.min(filteredLocations.length, (page + 1) * perPage ));

  const handleSort = useCallback((column, direction) => {
    setSortDirection(direction);
    setSortColumn(column);
  }, [sortColumn, sortDirection]);

  const {selectedResources, allResourcesSelected, handleSelectionChange, clearSelection} =
    useIndexResourceState(pagedLocations);

  useEffect(() => {
    if (loaderData.locations) {
      setLocations(loaderData.locations);
      setLocalLocationsCount(loaderData.locations.length);
    }
    setTimeout(() => setIsLoaded(true), 1000);
  }, [loaderData]);

  const shopify = useAppBridge();

  useEffect(() => {
    if (actionType && actionData?.message) {
      shopify.toast.show(actionData.message);
      
      if (actionType === 'export' && actionData?.csvData) {
        downloadExportedLocations(actionData.csvData);
      } else if (actionType === 'import') {
        clearSelection();
        setTimeout(() => {
          navigate('.', { replace: true });
        }, 100);
      } else if (actionType === 'delete' || actionType === 'bulkDelete') {
        clearSelection();
        setTimeout(() => {
          navigate('.', { replace: true });
        }, 100);
      } else if (actionType === 'updateVisibility') {
        clearSelection();
        setTimeout(() => {
          navigate('.', { replace: true });
        }, 100);
      } else if (actionType === 'addTags') {
        clearSelection();
        setTimeout(() => {
          navigate('.', { replace: true });
        }, 100);
      }
    } else if (actionType && actionData?.errors) {
      const errorMessages = Object.values(actionData.errors).join(', ');
      shopify.toast.show(errorMessages, { isError: true });
    }
  }, [actionType, actionData, shopify, clearSelection, navigate]);

  const nav = useNavigation();
  const isSaving =
    nav.state === "submitting" && nav.formData?.get("actionType") !== "delete";
  const isDeleting =
    nav.state === "submitting" && nav.formData?.get("actionType") === "delete";
  const isLoading = nav.state === "loading";
    
  const submit = useSubmit();

  function handleDeleteConfirm() {
    if (!locationToDelete) return;
    
    const data = new FormData();
    data.append('actionType', 'delete');
    data.append('locationId', locationToDelete);
    
    submit(data, { method: "post" });
    setIsDeleteModalOpen(false);
    setLocationToDelete(null);
  }
  
  function handleBulkDelete() {
    if (selectedResources.length === 0) return;
    
    const data = new FormData();
    data.append('actionType', 'bulkDelete');
    data.append('locationIds', JSON.stringify(selectedResources));

    submit(data, { method: "post" });
    clearSelection();
  }

  const handleUpgradePlan = () => {
    const shopDomain = shop || shopify.config?.shop;
    if (shopDomain) {
      const storeHandle = shopDomain.includes('.myshopify.com') 
        ? shopDomain.replace('.myshopify.com', '')
        : shopDomain;
      const pricingUrl = `https://admin.shopify.com/store/${storeHandle}/charges/dynamic-store-locator/pricing_plans`;
      
      if (window.top) {
        window.top.location.href = pricingUrl;
      } else {
        window.location.href = pricingUrl;
      }
    }
  };
  
  async function handleExport() {
    if (selectedResources.length === 0) return;
  
    const data = new FormData();
    data.append('actionType', 'export');
    data.append('locationIds', JSON.stringify(selectedResources));
    
    submit(data, { method: "post" });
  }
  
  function handleImport() {
    if (!importFile) {
      shopify.toast.show('Please select a file to import', { isError: true });
      return;
    }

    if (!importFile.name.toLowerCase().endsWith('.csv')) {
      shopify.toast.show('Please select a CSV file', { isError: true });
      return;
    }

    const data = new FormData();
    data.append('actionType', 'import');
    data.append('file', importFile);
    
    submit(data, { method: "post", encType: "multipart/form-data" });

    const importModal = document.getElementById('import-modal');
    if (importModal) {
      importModal.hide();
    }
    setImportFile(null);
  }

  function handleSetVisibility(isVisible) {
    if (selectedResources.length === 0) {
      shopify.toast.show('Please select locations first', { isError: true });
      return;
    }
    
    const data = new FormData();
    data.append('actionType', 'updateVisibility');
    data.append('locationIds', JSON.stringify(selectedResources));
    data.append('isVisible', isVisible.toString());
    
    submit(data, { method: "post" });
  }
  
  function handleAddTag(selectedTag) {
    if (selectedTag.length < 1) {
      console.log('No tag selected, skipping addition');
      return;
    }
    
    if (selectedResources.length === 0) {
      shopify.toast.show('Please select locations first', { isError: true });
      return;
    }
    
    console.log('Adding tag to locations:', {
      tag: selectedTag,
      locations: selectedResources
    });
    
    const data = new FormData();
    data.append('actionType', 'addTags');
    data.append('locationIds', JSON.stringify(selectedResources));
    data.append('tags', selectedTag);
    
    submit(data, { method: "post" });
  }

  //////////////////////////////////////////////////////////////////////////////////

  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  
  const sortOptions: IndexFiltersProps['sortOptions'] = [
    {label: 'Store Name', value: 'location asc', directionLabel: 'A-Z'},
    {label: 'Store Name', value: 'location desc', directionLabel: 'Z-A'},
    {label: 'Added', value: 'added asc', directionLabel: 'Ascending'},
    {label: 'Added', value: 'added desc', directionLabel: 'Descending'},
    {label: 'Updated', value: 'updated asc', directionLabel: 'Ascending'},
    {label: 'Updated', value: 'updated desc', directionLabel: 'Descending'},
  ];
  const [sortSelected, setSortSelected] = useState(['location asc']);
  const {mode, setMode} = useSetIndexFiltersMode(IndexFiltersMode.Filtering);
  const onHandleCancel = () => {};

  const onHandleSave = async () => {
    await sleep(1);
    return true;
  };

  const handleSourceFilterChange = useCallback(
    (value: string[]) => setSourceFilter(value),
    [],
  );
  const handleVisibilityFilterChange = useCallback(
    (value: string[]) => setVisibilityFilter(value),
    [],
  );
  const handleTagFilterChange = useCallback(
    (value: string[]) => setTagFilter(value),
    [],
  );
  const handleFiltersQueryChange = useCallback(
    (value: string) => setQueryValue(value),
    [],
  );
  const handleSourceFilterRemove = useCallback(
    () => setSourceFilter(undefined),
    [],
  );
  const handleVisibilityFilterRemove = useCallback(
    () => setVisibilityFilter(undefined),
    [],
  );
  const handleTagFilterRemove = useCallback(
    () => setTagFilter(undefined),
    [],
  );

  const handleQueryValueRemove = useCallback(() => setQueryValue(''), []);
  const handleFiltersClearAll = useCallback(() => {
    handleSourceFilterRemove();
    handleVisibilityFilterRemove();
    handleTagFilterRemove();
    handleQueryValueRemove();
  }, [
    handleSourceFilterRemove,
    handleVisibilityFilterRemove,
    handleTagFilterRemove,
    handleQueryValueRemove,
  ]);

  const filters = [
    {
      key: 'source',
      label: 'Source',
      filter: (
        <ChoiceList
          title="Source"
          titleHidden
          choices={[
            {label: 'Manual', value: 'Manual'},
            {label: 'Faire', value: 'Faire'},
            {label: 'National Retailer', value: 'Retailer'},
            {label: 'Shopify B2B', value: 'ShopifyB2B'},
          ]}
          selected={sourceFilter || []}
          onChange={handleSourceFilterChange}
          allowMultiple
        />
      ),
      shortcut: true,
    },
    {
      key: 'visibility',
      label: 'Visibility',
      filter: (
        <ChoiceList
          title="Source"
          titleHidden
          choices={[
            {label: 'Visible', value: 'Visible'},
            {label: 'Hidden', value: 'Hidden'},
          ]}
          selected={visibilityFilter || []}
          onChange={handleVisibilityFilterChange}
        />
      ),
      shortcut: true,
    },
    {
      key: 'tag',
      label: 'Tags',
      filter: (
        <ChoiceList
          title="Tag"
          titleHidden
          choices={availableTags.map((x, i) => ({value: x, label: x}))}
          selected={tagFilter || []}
          onChange={handleTagFilterChange}
          allowMultiple
        />
      ),
      shortcut: true,
    },
  ];

  const appliedFilters: IndexFiltersProps['appliedFilters'] = [];
  if (sourceFilter && !isEmpty(sourceFilter)) {
    const key = 'source';
    appliedFilters.push({
      key,
      label: disambiguateLabel(key, sourceFilter),
      onRemove: handleSourceFilterRemove,
    });
  }

  if (visibilityFilter && !isEmpty(visibilityFilter)) {
    const key = 'visibility';
    appliedFilters.push({
      key,
      label: disambiguateLabel(key, visibilityFilter),
      onRemove: handleVisibilityFilterRemove,
    });
  }

  if (tagFilter && !isEmpty(tagFilter)) {
    const key = 'tag';
    appliedFilters.push({
      key,
      label: disambiguateLabel(key, tagFilter),
      onRemove: handleTagFilterRemove,
    });
  }

  if (queryValue && !isEmpty(queryValue)) {
    const key = 'query';
    appliedFilters.push({
      key,
      label: disambiguateLabel(key, queryValue),
      onRemove: handleQueryValueRemove,
    });
  }

  const emptyStateMarkup = (
    <EmptySearchResult
      title={'No customers yet'}
      description={'Try changing the filters or search term'}
      withIllustration
    />
  );
  
  const resourceName = {
    singular: 'location',
    plural: 'locations',
  };


  const onEditClick = (e, id) => {
    e.preventDefault(); 
    e.stopPropagation();
    navigate(`./${id}`);
  }

  const onDeleteClick = (e, id) => {
    e.preventDefault(); 
    e.stopPropagation();
    // TODO
    setLocationToDelete(id);
    setIsDeleteModalOpen(true);
  }

  const rowMarkup = pagedLocations.map(
    (
      {id, location, address, source, marker, visible, added, updated, tags},
      index,
    ) => (
      <IndexTable.Row
        id={id}
        key={'location_' + id + '_' + index}
        selected={selectedResources.includes(id)}
        position={index}
      >
        <IndexTable.Cell>
          <Text variant="bodyXs" as="span">{page * perPage + index + 1}</Text>  
        </IndexTable.Cell>
        <IndexTable.Cell>
          {source !== 'Retailer' ? <a onClick={(e)=>onEditClick(e, id)} className='locationTitleLink'>
            <BlockStack gap="100">
              <Text variant="bodyMd" as="span">{location}</Text>
              <Text variant="bodyXs" as="span">{[address.address1, address.address2, address.city, address.state, address.zipcode].filter((x) => (x != '')).join(', ')}</Text>  
            </BlockStack>
          </a> : <BlockStack gap="100">
              <Text variant="bodyMd" as="span">{location}</Text>
              <Text variant="bodyXs" as="span">{source === 'Retailer' ? [address.city, address.state].filter((x) => (x != '')).join(', ') : [address.address1, address.address2, address.city, address.state, address.zipcode].filter((x) => (x != '')).join(', ')}</Text>  
            </BlockStack>}
        </IndexTable.Cell>
        <IndexTable.Cell>{renderSource(source)}</IndexTable.Cell>
        <IndexTable.Cell>
          <BlockStack align='center' inlineAlign='center'>
            <Card padding="200">
              <div className="markerWrapper" style={{width: '24px'}}>
                {renderMarker(marker)}
              </div>
            </Card>
          </BlockStack>
        </IndexTable.Cell>
        <IndexTable.Cell>
          <Tooltip content={tags.join(', ')}>
            <div style={{maxWidth: '150px', overflow:'hidden', textOverflow:'ellipsis'}}>{tags.join(', ')}</div>
          </Tooltip>
        </IndexTable.Cell>
        <IndexTable.Cell>
          {visible ? (<Badge tone="success">Visible</Badge>) : (<Badge>Hidden</Badge>)}
        </IndexTable.Cell>
        <IndexTable.Cell>{formateDate(added)}</IndexTable.Cell>
        <IndexTable.Cell>{formateDate(updated)}</IndexTable.Cell>
        {source !== 'Retailer' ? <>
          <IndexTable.Cell>
            <Button variant="plain" icon={DeleteIcon} accessibilityLabel="Delete" onClick={(e) => onDeleteClick(e, id)} />
            </IndexTable.Cell>
            <IndexTable.Cell>
              <a onClick={(e)=>onEditClick(e, id)}><Button variant="plain">Edit</Button></a>
          </IndexTable.Cell>
        </> : null}
      </IndexTable.Row>
    ),
  );

  //////////////////////////////////////////////////////////////////////////////////

  const UpdateAction = (field: string, value: any) => {
    if (field === 'file') {
      setImportFile(value);
    }
  }

  const promotedBulkActions = [
    {
      content: 'Set As Visible',
      onAction: () => handleSetVisibility(true),
      disabled: selectedResources.length === 0,
    },
    {
      content: 'Set As Hidden',
      onAction: () => handleSetVisibility(false),
      disabled: selectedResources.length === 0,
    },
    {
      content: <CheckListPop 
                label='Add Tags' 
                suffix={<Icon source={PlusIcon}/>} 
                options={availableTags.map((x, i) => ({value: x, label: x}))} 
                onChange={(selected: string) => handleAddTag(selected)} 
              />
    }
  ];

  return (
    <>
      <Page 
        title="All Locations"
        primaryAction={{
          content: 'Add Location',
          icon: PlusCircleIcon,
          url: '/app/locations/new',
        }}
        secondaryActions={[
          {
            content: 'Export',
            icon: ExportIcon,
            disabled: selectedResources.length === 0,
            onAction: handleExport,
          },
          ...(shouldShowImport() ? [{
            content: 'Import',
            icon: ImportIcon,
            onAction() {
              document.getElementById('import-modal')?.show();
            },
          }] : []),
          {
            content: 'Delete',
            icon: DeleteIcon,
            disabled: selectedResources.length === 0,
            onAction: handleBulkDelete,
          },
        ]}
      >
        {isLoading && (<LoadingScreen />)}

        {isPlanLimitExceeded() && (
          <Box paddingBlockEnd="400">
            <Card>
              <BlockStack gap="200">
                <Text as="h4" variant="headingMd" tone="critical">
                  You've reached the locations limit on your current plan. You must upgrade in order to show all locations.
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  Current locations: {localLocationsCount || 0} / {planLimits?.maxLocations === 0 ? 'Unlimited' : planLimits?.maxLocations}
                </Text>
                <Box>
                  <Button onClick={handleUpgradePlan}>Upgrade My Plan</Button>
                </Box>
              </BlockStack>
            </Card>
          </Box>
        )}
        <Card>
          <IndexFilters
          // sortOptions={sortOptions}
            sortSelected={sortSelected}
            queryValue={queryValue}
            queryPlaceholder="Searching in All Locations"
            onQueryChange={handleFiltersQueryChange}
            onQueryClear={() => setQueryValue('')}
            onSort={setSortSelected}
            tabs={[]}
            selected={0}
            filters={filters}
            appliedFilters={appliedFilters}
            onClearAll={handleFiltersClearAll}
            mode={mode}
            setMode={setMode}
          />
          <IndexTable
            condensed={useBreakpoints().smDown}
            resourceName={resourceName}
            itemCount={pagedLocations.length}
            emptyState={emptyStateMarkup}
            hasMoreItems={page < (maxPage - 1)}
            selectedItemsCount={
              allResourcesSelected ? 'All' : selectedResources.length
            }
            onSelectionChange={handleSelectionChange}
            sortable={[false, true, true, false, false, true, true, true, false, false]}
            sortColumnIndex={sortColumn}
            sortDirection={sortDirection}
            onSort={handleSort}
            headings={[
              {title: 'No'},
              {title: 'Store Name', id:'location'},
              {title: 'Source', id:'source'},
              {title: 'Map Marker'},
              {title: 'Tags'},
              {title: 'Visibility', id:'visible'},
              {title: 'Added', id:'added'},
              {title: 'Updated', id:'updated'},
              {title: ''},
              {title: ''},
            ]}
            pagination={{
              hasPrevious: (page > 0),
              onPrevious: () => setPage((page) => Math.max(0, page - 1)),
              hasNext: (page < (maxPage - 1)),
              onNext: () => setPage((page) => Math.min(maxPage - 1, page + 1)),
              label: `${page * perPage + 1}-${Math.min((page + 1) * perPage, filteredLocations.length)} of ${filteredLocations.length}`,
            }}
            promotedBulkActions={promotedBulkActions}
          >
            {rowMarkup}
          </IndexTable>
        </Card>
        
        <Modal id="import-modal">
          <Box padding="400">
            <Grid>
              <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 4, xl: 4}}>
                <div className='rightBorderAboveSm'>
                  <BlockStack gap='200'>
                    <Text as='h4' variant='headingMd'>Download the template</Text>
                    <Text as='p' variant='bodyMd'>Download the .csv template below to add in your locations all in one shot!</Text>
                    <Box>
                      <Button icon={FileIcon} 
                        onClick={() => downloadCsvTemplate()}
                      >
                        Download the .csv Template
                      </Button>
                    </Box>
                  </BlockStack>
                </div>
              </Grid.Cell>
              <Grid.Cell columnSpan={{xs: 6, sm: 3, md: 3, lg: 4, xl: 4}}>
                <BlockStack gap='200'>
                  <Text as='h4' variant='headingMd'>Upload Your List</Text>
                  <Text as='p' variant='bodyMd'>When your list is ready, select or drag/drop your template below to upload your locations to Store Locator</Text>
                  <Box>
                    <UploadBlock file='' update={UpdateAction} />
                  </Box>
                </BlockStack>
              </Grid.Cell>
            </Grid>
          </Box>

          <TitleBar title='Bulk Import Your Locations'>
            <button variant="primary" onClick={handleImport}>Import Location List</button>
          </TitleBar>
        </Modal>

      </Page>

      <PolarisModal
        open={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete Location"
        primaryAction={{
          content: 'Delete',
          destructive: true,
          loading: isDeleting,
          onAction: handleDeleteConfirm,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: () => setIsDeleteModalOpen(false),
          },
        ]}
      >
        <PolarisModal.Section>
          <Text>
            Are you sure you want to delete this location? This action cannot be undone.
          </Text>
        </PolarisModal.Section>
      </PolarisModal>
    </>
  );
}
