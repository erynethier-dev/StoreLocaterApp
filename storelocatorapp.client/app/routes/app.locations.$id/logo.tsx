import { useState } from "react";
import {
  Bleed,
  Box,
  Button,
  Card,
  DropZone,
  Grid,
  Icon,
  InlineStack,
  Select,
  Text,
  TextField,
  Thumbnail,
  BlockStack,
} from "@shopify/polaris";
import { XCircleIcon, XIcon, DeleteIcon } from "@shopify/polaris-icons";

import { SocialsType, socialOptions } from "./defines";

interface LogoBlockProps {
  logo: string,
  update: Function,
}

export function LogoBlock({logo, update}:LogoBlockProps) {
  const [data, setData] = useState(logo);
  const [uploading, setUploading] = useState(false);
  
  const [files, setFiles] = useState<File[]>([]);
  
  const handleDropZoneDrop = async (_dropFiles: File[], acceptedFiles: File[], _rejectedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    setFiles(acceptedFiles);
    setUploading(true);
    
    try {
      const file = acceptedFiles[0];
      const formData = new FormData();
      formData.append('logo', file);
      formData.append('action', 'upload-logo');
      
      // Include old file path for cleanup
      if (logo) {
        formData.append('oldFilePath', logo);
      }
      
      const response = await fetch('/app/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (response.ok) {
        const result = await response.json();
        // Update with the public URL path
        update('logo', result.filePath);
      } else {
        const errorData = await response.json();
        console.error('Upload failed:', errorData.error);
        setFiles([]);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setFiles([]);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = () => {
    setFiles([]);
    update('logo', '');
  };

  const validImageTypes = ['image/gif', 'image/jpeg', 'image/png', 'image/svg+xml'];

  const fileUpload = !files.length && !logo && (
    <DropZone.FileUpload 
      actionHint="Accepts .gif, .jpg, .png and .svg" 
      disabled={uploading}
    />
  );

  const fileList = files.map((file, index) => (
    <InlineStack wrap={false} blockAlign='center' gap="200" key={'file-' + file.name + '-' + index}>
      <a href="#" onClick={(e) => {e.preventDefault(); handleRemoveLogo();}}>
        <Icon source={XCircleIcon} />
      </a>
      <Text as='span' variant='bodySm'>{file.name}</Text>
    </InlineStack>
  ));

  const uploadedFiles = (files.length > 0 || logo) && (
    <div style={{padding: '0', height: '100%', display:'flex',alignItems:'center', justifyContent:'center'}}>
      <BlockStack gap="100" align='center'>
        {files.length > 0 ? (
          files.map((file, index) => (
            <BlockStack key={'file-thumb-' + file.name + '-' + index} align='center' inlineAlign='center'>
              <Thumbnail
                size="medium"
                alt={file.name}
                source={
                  validImageTypes.includes(file.type)
                    ? window.URL.createObjectURL(file)
                    : XIcon
                }
              />
              <Bleed marginBlockStart="200">
                <a onClick={(e) => {e.preventDefault(); e.stopPropagation(); handleRemoveLogo();}}>
                  <Icon source={XIcon} />
                </a>
              </Bleed>
            </BlockStack>
          ))
        ) : logo ? (
          <BlockStack align='center' inlineAlign='center'>
            <Thumbnail
              size="medium"
              alt="Current logo"
              source={logo}
            />
            <Bleed marginBlockStart="200">
              <a onClick={(e) => {e.preventDefault(); e.stopPropagation(); handleRemoveLogo();}}>
                <Icon source={XIcon} />
              </a>
            </Bleed>
          </BlockStack>
        ) : null}
      </BlockStack>
    </div>
  );

  if (uploading) {
    return (
      <Card>
        <BlockStack gap="200">
          <BlockStack gap="100">
            <Text as="h4" variant="headingMd">Add a logo for this location</Text>
            <Text as="p" variant="bodySm" tone="subdued">Uploading...</Text>
          </BlockStack>
        </BlockStack>
      </Card>
    );
  }

  return (
    <Card>
      <BlockStack gap="200">
        
        <BlockStack gap="100">
          <Text as="h4" variant="headingMd">Add a logo for this location</Text>
          <Text as="p" variant="bodySm" tone="subdued">Add your Company Logo to this location</Text>
        </BlockStack>
          
        <BlockStack gap="100">
          <Grid columns={{xs: 1, sm: 1, md: 2, lg: 2, xl: 2}}>
            <Grid.Cell>
            <DropZone onDrop={handleDropZoneDrop} allowMultiple={false}>
              {uploadedFiles}
              {fileUpload}
            </DropZone>
            </Grid.Cell>
            <Grid.Cell>
              <BlockStack gap="200">
                <Text as='p' variant='bodyMd'>We support .gif, .jpg, .png, and .svg files up to 3MB</Text>
                {fileList}
              </BlockStack>
            </Grid.Cell>
          </Grid>
        </BlockStack>
        
      </BlockStack>
    </Card>
  );
}
