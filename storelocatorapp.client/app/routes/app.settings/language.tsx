import {useState, useCallback} from 'react';
import {
  Layout,
  Card,
  FormLayout,
  Select,
  Box,
  Button,
  InlineStack,
  Text,
} from "@shopify/polaris";

interface LanguageFormProps {
  options: Array<{label: string, value: string}>,
  value: string,
  updateAction: Function,
}

export function LanguageForm(props: LanguageFormProps) {
  const {options, value, updateAction} = props;
  const [selectedLanguage, setSelectedLanguage] = useState(value);
  const [isDirty, setIsDirty] = useState(false);

  const handleLangChange = useCallback(
    (newValue: string) => {
      setSelectedLanguage(newValue);
      setIsDirty(newValue !== value);
    },
    [value],
  );

  const handleSave = useCallback(() => {
    updateAction(selectedLanguage);
    setIsDirty(false);
  }, [selectedLanguage, updateAction]);

  return (
    <Box paddingBlock="400">
      <Layout>
        <Layout.AnnotatedSection
          id="langSettings"
          title="Change Language"
          description="Change the language of the app. Select the desired language from the dropdown list."
        >
          <Card>
            <Box padding="400">
              <FormLayout>
                <Select
                  id="lang"
                  label="Select Language"
                  options={options}
                  onChange={handleLangChange}
                  value={selectedLanguage}
                  requiredIndicator={true}
                />

                <InlineStack align="end">
                  <Button
                    primary
                    onClick={handleSave}
                    disabled={!isDirty}
                  >
                    Save
                  </Button>
                </InlineStack>
              </FormLayout>
            </Box>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Box>
  );
}
