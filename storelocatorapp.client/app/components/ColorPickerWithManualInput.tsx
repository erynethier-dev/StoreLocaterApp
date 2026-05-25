import {useState, useEffect} from 'react';
import { 
  Button, 
  Text, 
  TextField, 
  Box, 
  InlineStack, 
  BlockStack,
} from "@shopify/polaris";

const ColorPickerWithManualInput = ({ 
  label, 
  value, 
  onChange, 
  helpText 
}) => {
  const [manualInput, setManualInput] = useState(value);
  const [showManualInput, setShowManualInput] = useState(false);

  useEffect(() => {
    setManualInput(value);
  }, [value]);

  const handleManualInputChange = (newValue) => {
    setManualInput(newValue);
    if (/^#[0-9A-F]{6}$/i.test(newValue)) {
      onChange(newValue);
    }
  };

  return (
    <BlockStack gap="200">
      <InlineStack gap="200" align="space-between">
        <Text as="p" variant="bodyMd">{label}</Text>
        <Button 
          size="micro" 
          onClick={() => setShowManualInput(!showManualInput)}
          variant={showManualInput ? "primary" : "tertiary"}
        >
          {showManualInput ? "Hide" : "Manual"}
        </Button>
      </InlineStack>
      
      <div style={{
        width: '100%',
        height: '40px',
        backgroundColor: value,
        border: '1px solid #ccc',
        borderRadius: '4px',
        cursor: 'pointer'
      }}
      onClick={() => {
        const input = document.createElement('input');
        input.type = 'color';
        input.value = value;
        input.addEventListener('change', (e) => onChange(e?.target?.value));
        input.click();
      }}
      />
      
      {showManualInput && (
        <TextField
          label="Hex Color Code"
          value={manualInput}
          autoComplete=''
          onChange={handleManualInputChange}
          placeholder="#000000"
          helpText={helpText || "Enter a valid hex color code (e.g., #FF0000)"}
          error={manualInput && !/^#[0-9A-F]{6}$/i.test(manualInput) ? "Invalid hex color format" : undefined}
        />
      )}
    </BlockStack>
  );
};

export default ColorPickerWithManualInput;