import { LocationType, sampleLocation, emptyLocation } from "../routes/app.locations.$id/defines";

export const LocationModel = {
  validate: (data) => {
    const errors = {};
    // TODO
    
    if (!data.location || data.location.trim() === "") {
      errors["location"] = "Location name is required";
    }
    
    const address = data.address;

    if (!address.address1 || address.address1.trim() === "") {
      errors["address.address1"] = "Address line 1 is required";
    }

    if (!address.city || address.city.trim() === "") {
      errors["address.city"] = "City is required";
    }

    if (!address.state || address.state.trim() === "") {
      errors["address.state"] = "State is required";
    }

    if (!address.zipcode || address.zipcode.trim() === "") {
      errors["address.zipcode"] = "Zip code is required";
    }

    return errors;
  },
  
  create: async ({ data }) => {
    // TODO
    try {
      const locationData = this.prepareDataForApi(data);
      
      const request = new Request(`${process.env.API_DOMAIN}/api/Locations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': data.authHeader || '',
        },
        body: JSON.stringify(locationData),
      });
      
      const { session } = await authenticate.admin(request);
      
      const response = await fetch(`${process.env.API_DOMAIN}/api/Locations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify(locationData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create location');
      }

      const location = await response.json();
      return { location };
    } catch (error) {
      console.error('Error creating location:', error);
      return { 
        errors: { 
          _app: error.message || 'An error occurred while creating the location' 
        } 
      };
    }
  },
  
  update: async ({ data }) => {
    // TODO
    try {
      const locationData = this.prepareDataForApi(data);
      
      const request = new Request(`${process.env.API_DOMAIN}/api/Locations`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': data.authHeader || '',
        },
        body: JSON.stringify(locationData),
      });
      
      const { session } = await authenticate.admin(request);
      
      const response = await fetch(`${process.env.API_DOMAIN}/api/Locations`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify(locationData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update location');
      }

      const location = await response.json();
      return { location };
    } catch (error) {
      console.error('Error updating location:', error);
      return { 
        errors: { 
          _app: error.message || 'An error occurred while updating the location' 
        } 
      };
    }
  },
  delete: async ({ id, authHeader }) => {
    try {
      const request = new Request(`${process.env.API_DOMAIN}/api/Locations/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': authHeader || '',
        }
      });
      
      const { session } = await authenticate.admin(request);
      
      const response = await fetch(`${process.env.API_DOMAIN}/api/Locations/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.accessToken}`,
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete location');
      }

      return { success: true };
    } catch (error) {
      console.error('Error deleting location:', error);
      return { 
        errors: { 
          _app: error.message || 'An error occurred while deleting the location' 
        } 
      };
    }
  },
  prepareDataForApi(data) {
    const processedData = { ...data };
    
    const fieldsToProcess = ['address', 'socials', 'hrs', 'marker', 'tags'];
    
    fieldsToProcess.forEach(field => {
      if (typeof processedData[field] === 'string') {
        try {
          processedData[field] = JSON.parse(processedData[field]);
        } catch (e) {
          console.error(`Error parsing ${field}:`, e);
        }
      }
    });

    delete processedData.authHeader;
    delete processedData.shop;
    delete processedData.action;
    
    return processedData;
  }
}