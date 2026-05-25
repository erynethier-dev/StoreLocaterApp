import { useEffect, useState } from "react";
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
  Banner,
} from "@shopify/polaris";
import { XCircleIcon, XIcon, DeleteIcon, NoteIcon } from "@shopify/polaris-icons";

interface UploadBlockProps {
  file: string;
  update: Function;
}

export function UploadBlock({file, update}: UploadBlockProps) {
  const [data, setData] = useState([]);
  
  const [files, setFiles] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  
  const handleDropZoneDrop = (_dropFiles: File[], acceptedFiles: File[], rejectedFiles: File[]) => {
    if (rejectedFiles.length > 0) {
      setErrorMessage("Please upload a valid CSV file.");
      return;
    }
    
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      if (file.type !== 'text/csv' && !file.name.toLowerCase().endsWith('.csv')) {
        setErrorMessage("Please upload a CSV file format.");
        return;
      }
      
      setErrorMessage("");
      setFiles([file]);
      update('file', file);
    }
  };
  const validFileTypes = ['text/csv'];

  const fileUpload = !files.length && <DropZone.FileUpload actionHint="Click to choose a file, or drag/drop your .csv file here" />;
  const fileList = files.map((file, index) => (
    <InlineStack wrap={false} blockAlign='center' gap="200" key={'file-' + file.name + '-' + index}>
      <a href="#" onClick={(e) => {
        e.preventDefault(); 
        setFiles([]);
        setErrorMessage("");
        update('file', null);
      }}>
        <Icon source={XCircleIcon} />
      </a>
      <Text as='span' variant='bodySm'>{file.name}</Text>
    </InlineStack>
  ));
  
  const uploadedFiles = files.length > 0 && (
    <div style={{padding: '0', height: '100%', display:'flex', alignItems:'center', justifyContent:'center'}}>
      <BlockStack gap="100" align='center'>
        {files.map((file, index) => (
          <BlockStack key={'file-thumb-' + file.name + '-' + index} align='center' inlineAlign='center'>
            <Thumbnail
              size="medium"
              alt={file.name}
              source={
                validFileTypes.includes(file.type) || file.name.toLowerCase().endsWith('.csv')
                  ? NoteIcon
                  : XIcon
              }
            />
            <Bleed marginBlockStart="200">
              <a onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setFiles([]);
                setErrorMessage("");
                update('file', null);
              }}>
                <Icon source={XIcon} />
              </a>
            </Bleed>
          </BlockStack>
        ))}
      </BlockStack>
    </div>
  );
  
  return (

    <BlockStack gap="300">
      {errorMessage && (
        <Banner status="critical" onDismiss={() => setErrorMessage("")}>
          <p>{errorMessage}</p>
        </Banner>
      )}
      
      <DropZone
        onDrop={handleDropZoneDrop}
        allowMultiple={false}
        accept=".csv,text/csv"
        errorOverlayText="File type must be .csv"
      >
        {uploadedFiles}
        {fileUpload}
      </DropZone>
      
      <BlockStack gap="200">
        {fileList}
      </BlockStack>
      
      <Text as="p" variant="bodySm" tone="subdued">
        Note: The CSV file must include the following columns: LocationName, Address1, Address2, City, State, Zipcode, PhoneNumber, Website, and hours for each day of the week (Sunday_Hours, Monday_Hours, etc.)
      </Text>
      
      <Text as="p" variant="bodySm" tone="subdued">
        Hours format: Enter hours as "HH:MM-HH:MM" (e.g., "9:00-17:00"), "Closed", or leave blank for closed days.
      </Text>
    </BlockStack>
  );
}
