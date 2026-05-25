import {useState} from 'react';
import { useAppBridge } from "@shopify/app-bridge-react";
import {
  Layout,
  BlockStack,
  Card,
  Text,
  Select,
  Box,
  Grid,
  RangeSlider,
  InlineStack,
  Thumbnail,
  Icon,
  DropZone,
  Bleed,
  Button,
  Spinner
} from "@shopify/polaris";
import { 
  XCircleIcon,
  XIcon, 
} from "@shopify/polaris-icons";

import { ColorPickerBox } from '../../components/ColorBox';
import { MarkerType, markerTypes, markerWidthList, markerHeightList } from './defines';

interface MarkerBlockProps {
  settings: MarkerType,
  update: Function,
  section?: string,
}
export const MarkerBlock = ({settings, update, section = ''} : MarkerBlockProps) => {
  
  const [data, setData] = useState(settings);
  const shopify = useAppBridge();
  const [isUploading, setIsUploading] = useState(false);
  
  const onUpdate = (field:string, value:(string|number)) => {
    setData(prev => {
      const newData = { ...prev, [field]: value };
      update('marker', newData);
      return newData;
    });
  }

  const onUpdateMarkerIcon = (icon:string) => {
    onUpdate('preset', icon);
  }

  const markerIconClass = (icon:string) => {
    let initialClass = 'markerTypeButton';
    if (section == 'location') initialClass += ' small ';
    return initialClass + ((icon == data.preset) ? ' active' : '');
  }

  const [files, setFiles] = useState<File[]>([]);

  const previewFile = data.custom && (
    <div style={{height:'100%', width: '100%', display:'flex', alignItems:'center', justifyContent:'center'}}>
      <Thumbnail
        size="medium"
        alt="preview file"
        source={
          data.custom
        }
      />
    </div>
  );

  const validImageTypes = ['image/gif', 'image/jpeg', 'image/png', 'image/svg+xml'];
  const handleDropZoneDrop = async (
    _dropFiles: File[],
    acceptedFiles: File[],
    _rejectedFiles: File[]
  ) => {
    if (!acceptedFiles.length) return;

    const file = acceptedFiles[0];
    setFiles((files) => [file]);
    setIsUploading(true); 
    try {
      const formData = new FormData();
      formData.append("action", "file");
      formData.append("filename", file.name);
      formData.append("filetype", file.type);
      formData.append("file", file);
      const response = await fetch("/file", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();
      onUpdate('custom', result.resourceUrl);
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setIsUploading(false);
    }
  };

  const fileUpload = !files.length && data.custom == '' && <DropZone.FileUpload actionHint="Accepts .gif, .jpg, .png and .svg" />;
  const fileList = files.map((file, index) => (
    <InlineStack wrap={false} blockAlign='center' gap="200" key={'file-' + file.name + '-' + index}>
      <a href="#" onClick={(e) => {e.preventDefault(); setFiles([]); onUpdate('custom', '');}}>
        <Icon source={XCircleIcon} />
      </a>
      <Text as='span' variant='bodySm'>{file.name}</Text>
    </InlineStack>
  ));

  const uploadedFiles = files.length > 0 && data.custom == '' && (
    <div style={{padding: '0', height: '100%', display:'flex',alignItems:'center', justifyContent:'center'}}>
      <BlockStack gap="100" align='center'>
        {files.map((file, index) => (
          <BlockStack key={'file-preview-' + file.name + '-' + index} align='center' inlineAlign='center'>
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
              <a onClick={(e) => {e.preventDefault(); e.stopPropagation(); setFiles([]); onUpdate('custom', '');}}>
                <Icon source={XIcon} />
              </a>
            </Bleed>
          </BlockStack>
        ))}
      </BlockStack>
    </div>
  );

  return (
    <Box>
      <Box paddingBlockEnd='200'>
        <BlockStack gap="100">
          <Text as="h5" variant="bodyMd" fontWeight='semibold'>Styled Marker</Text>
          <Text as="p" variant="bodySm">Choose a style and color for your location marker</Text>
        </BlockStack>
      </Box>
      <Grid columns={{xs: 1, sm: 1, md: 2, lg: 2, xl: 2}}>
        <Grid.Cell>
          <div className='rightBorderAboveMd' style={{minHeight:'100%', paddingRight:'20px', width:'100%'}}>
            <BlockStack gap="200">
              <InlineStack gap="100">
                {markerTypes.map(({value, icon}, index) => 
                  <a href="#" className={markerIconClass(value)} onClick={(e) => {e.preventDefault(); onUpdateMarkerIcon(value)}} key={'marker-' + value}>
                    {icon}
                  </a>
                )}
            </InlineStack>
              { data.preset == 'custom' && (
                <BlockStack gap="100">
                  <Text as='p' variant='bodyMd'>Add your custom marker</Text>
                  <Grid columns={{xs: 1, sm: 1, md: 2, lg: 2, xl: 2}}>
                    <Grid.Cell>
                    <DropZone onDrop={handleDropZoneDrop} allowMultiple={false}>
                      {isUploading ? (
                        <div style={{ textAlign: "center", padding: "20px" }}>
                          <Spinner accessibilityLabel="Uploading file" size="large" />
                        </div>
                      ) : (
                        <>
                          {uploadedFiles}
                          {fileUpload}
                          {previewFile}
                        </>
                      )}
                    </DropZone>
                    </Grid.Cell>
                    <Grid.Cell>
                      <BlockStack gap="200">
                        <Text as='p' variant='bodyMd'>Icon must be square dimensions at least 100x100 pixels in size.</Text>
                        {fileList}
                      </BlockStack>
                    </Grid.Cell>
                  </Grid>
                </BlockStack>
              )}
            </BlockStack>
          </div>

        </Grid.Cell>

        <Grid.Cell>
          <BlockStack gap='200'>
            <ColorPickerBox disabled={data.preset == 'custom'} label='Marker Color' value={data.color} update={(color:string) => {onUpdate('color', color);}} />
            <BlockStack gap='100'>
              <Select
                label="marker height"
                requiredIndicator
                options={markerHeightList}
                onChange={(value: string) => onUpdate('height', value)}
                value={data.height}
              />
              <Select
                label="marker width"
                requiredIndicator
                options={markerWidthList}
                onChange={(value: string) => onUpdate('width', value)}
                value={data.width}
              />
            </BlockStack>
          </BlockStack>
        </Grid.Cell>

      </Grid>
    </Box>
  );
}
