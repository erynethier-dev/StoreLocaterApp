import { useState, useEffect } from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData, useActionData, useNavigation, useSubmit } from "@remix-run/react";
import {
    Page,
    InlineStack,
    Text,
    BlockStack,
    Tooltip,
    Card,
    Spinner,
    Banner,
    Grid,
    Checkbox,
    Icon,
    Button,
    Box,
    Divider,
    Select,
    ChoiceList,
    Tag,
    Modal,
    TextField
} from "@shopify/polaris";

import {
    QuestionCircleIcon,
    StoreManagedIcon,
    SearchIcon,
    ChevronDownIcon,
    ChevronUpIcon,
    ProductIcon,
    ProductFilledIcon
} from "@shopify/polaris-icons"

import { retailers as defaultRetailers, RetailerType, defaultRetailerSetting, states, retailers } from './defines';
import { categories as defaultCategories, CategoryType, states as defaultStates, StateType } from './defines';

import { useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../../shopify.server";
import { Skeleton } from './skeleton';
import { LoadingScreen } from 'app/components/LoadingScreen';
import { flatRoutes } from '@remix-run/fs-routes';

async function makeApiRequest(url, method = 'GET', data = null, headers = {}) {
    const options = {
        method,
        headers
    };

    if (data && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    if (response.status === 204) {
        return null;
    }

    return await response.json();
}

export async function action({ request, params }) {
    const { session } = await authenticate.admin(request);
    const { shop, accessToken } = session;

    /** @type {any} */
    const formData = await request.formData();
    const data = {
        ...Object.fromEntries(formData),
        shop,
    };

    const authHeader = request.headers.get('authorization');
    const headers = {
        'Authorization': `${authHeader}`,
        'Content-Type': 'application/json'
    };

    if (formData.has('retailersAction') && formData.get('retailersAction') === 'updateRetailers') {
        try {
            const retailers = JSON.parse(formData.get('retailers'));
            const responseRetailers = await makeApiRequest(`${process.env.API_DOMAIN}/api/Retailers/map-to-shop`, 'POST', retailers, headers);
            
            return Response.json({ responseRetailers });
        } catch (error) {
            console.error("Retailers API error:", error);
            return Response.json({
                errors: { api: error.message, headers: headers, shop: shop, retailers: JSON.parse(formData.get('retailers')) }
            }, { status: 500 });
        }
    }

    if (formData.has('retailersAction') && formData.get('retailersAction') === 'updateRetailer') {
        try {
            const retailer = JSON.parse(formData.get('retailer') ?? "{}");
            const responseRetailer = await makeApiRequest(
                `${process.env.API_DOMAIN}/api/Retailers/Settings`,
                "PUT",
                retailer,
                headers
            );
            const settings = {
                updatedRetailer: true
            };
            return {settings: settings};
        } catch (error) {
            console.error("Retailers API error:", error);
            return Response.json({
                errors: { api: error?.message || String(error) },
                retailer: JSON.parse(formData.get('retailer') ?? "{}"),
            }, { status: 500 });
        }
    }

    if (formData.has('retailersAction') && formData.get('retailersAction') === 'getRetailer') {
        try {
            const retailerId = parseInt(JSON.parse(formData.get('retailerId')));
            const requestURL = `${process.env.API_DOMAIN}/api/Retailers/${retailerId}`;
            const responseRetailerSettings = await makeApiRequest(requestURL, 'GET', null, headers);
            const settings = {
                retailerSettings: responseRetailerSettings
            }
            return {settings: settings};
        } catch (error) {
            console.error("Retailers API error:", error);
            return Response.json({
                errors: { api: error.message }
            }, { status: 500 });
        }
    }
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
    const { session } = await authenticate.admin(request);
    const { shop, accessToken } = session;
    // TODO - Load settings
    const authHeader = request.headers.get('authorization');
    const headers = {
        'Authorization': `${authHeader}`,
        'Content-Type': 'application/json'
    };

    try {
        const [retailersResponse, retailersMappingResponse, subscriptionResponse, searchTagsResponse, retailerLocationsResponse, retailerLocationsByStateResponse] = await Promise.all([
            makeApiRequest(`${process.env.API_DOMAIN}/api/retailers`, 'GET', null, headers),
            makeApiRequest(`${process.env.API_DOMAIN}/api/Retailers/map-to-shop`, 'GET', null, headers),
            makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription`, 'GET', null, headers).catch(error => {
                console.error("Subscription API error:", error);
                return null;
            }),
            makeApiRequest(`${process.env.API_DOMAIN}/api/AppSettings/SearchFilters`, 'GET', null, headers),
            makeApiRequest(`${process.env.API_DOMAIN}/api/Retailers/locations`, 'GET', null, headers),
            makeApiRequest(`${process.env.API_DOMAIN}/api/Retailers/locations-by-state`, 'GET', null, headers),
        ]);

        let settings = {};

        if (searchTagsResponse && Array.isArray(searchTagsResponse)) {
            settings = {
                searchTags: searchTagsResponse
            }
        }

        if (retailerLocationsResponse && Array.isArray(retailerLocationsResponse)) {
            settings = {
                ...settings,
                retailerLocations: retailerLocationsResponse
            }
        }

        if (retailerLocationsByStateResponse && Array.isArray(retailerLocationsByStateResponse)) {
            settings = {
                ...settings,
                retailerLocationsByState: retailerLocationsByStateResponse
            }
        }

        if (retailersMappingResponse && Array.isArray(retailersMappingResponse)) {
            settings = {
                ...settings,
                retailers: retailersMappingResponse.map(id => id.toString()),
            };
        } else {
            settings = {
                retailers: []
            };
        }

        // Determine visiblity via current plan
        let visibleRetailers = false;
        if (subscriptionResponse && subscriptionResponse.plan) {
            visibleRetailers = subscriptionResponse.plan.retailerLocations;
        }

        return Response.json({
            settings,
            availableRetailers: retailersResponse,
            visibleRetailers: visibleRetailers
        });
    } catch (error) {
        console.error("API error:", error);
        let fallbackPlans = [];
        let fallbackSubscription = null;

        try {
            [fallbackPlans, fallbackSubscription] = await Promise.all([
                makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription/Plans`, 'GET', null, headers),
                makeApiRequest(`${process.env.API_DOMAIN}/api/Subscription`, 'GET', null, headers).catch(() => null)
            ]);
        } catch (criticalError) {
            console.error("Critical APIs also failed:", criticalError);
        }

        let visibleRetailers = false;
        if (fallbackSubscription && fallbackSubscription.plan) {
            visibleRetailers = fallbackSubscription.plan.retailerLocations;
        }

        return Response.json({
            visibleRetailers,
            accessToken: null,
        });
    }
}

export default function Index() {
    const loaderData = useLoaderData<typeof loader>();
    const actionData = useActionData<typeof action>();
    const visibleRetailers = loaderData.visibleRetailers;
    const selected = loaderData?.settings?.retailers;
    const apiRetailers = loaderData?.availableRetailers;
    const apiTags = loaderData?.settings?.searchTags;
    const settings = actionData ? actionData.settings : false;
    const [tags, setTags] = useState<Array<CategoryType>>(defaultCategories);
    const [selectedRetailers, setSelectedRetailers] = useState(Array);
    const [selectedRetailer, setSelectedRetailer] = useState(Object);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [retailers, setRetailers] = useState<Array<RetailerType>>(defaultRetailers);
    const [states, setStates] = useState<Array<StateType>>(defaultStates);
    const [allRetailers, setAllRetailers] = useState<Array<RetailerType>>(defaultRetailers);
    const [searchValue, setSearchValue] = useState('');
    const [categories, setCategories] = useState<Array<CategoryType>>(defaultCategories);
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

    const [selectedTags, setSelectedTags] = useState<String[]>([]);
    const [selectedStates, setSelectedStates] = useState<String[]>([]);
    const [customPopupMessage, setCustomPopupMessage] = useState(defaultRetailerSetting.customPopupMessage);
    const [active, setActive] = useState(false);
    const [activeTag, setActiveTag] = useState(false);
    const [activeState, setActiveState] = useState(false);
    const [showEditRetailer, setShowEditRetailer] = useState(false);

    const submit = useSubmit();

    const handleClick = () => setActive((prev) => !prev);
    const handleClickTag = () => setActiveTag((prev) => !prev);
    const handleClickState = () => {setActiveState((prev) => !prev); setActiveTag(false);}
    const shopify = useAppBridge();
    
    const handleRemove = (value: string) => {
        if (value == 'all') {
            setSelectedCategories([]);
            handleCategoryChange([]);
        } else {
            const updatedCategories = selectedCategories.filter((v) => v !== value);
            setSelectedCategories((prev) => prev.filter((v) => v !== value));
            handleCategoryChange(updatedCategories);
        }
    }; 
   
    useEffect(() => {
        if (settings?.updatedRetailer) {
            shopify.toast.show("The settings have been updated.");
            setShowEditRetailer(false);
            setIsLoading(false);
        }

        if (settings?.retailerSettings) {
            setCustomPopupMessage(settings.retailerSettings.customPopupMessage);
            setSelectedStates(settings.retailerSettings.states);
            setSelectedTags(settings.retailerSettings.tags);
            setIsLoading(false);
        }
    }, [settings]);

    useEffect(() => {
        if (apiTags && apiTags.length > 0) {
            const mappedTags = apiTags.map(tag => ({
                value: tag.id.toString(),
                label: tag.tag,
            }));

            setTags(mappedTags);
        }
    }, [apiTags]);

    useEffect(() => {
        if (apiRetailers && apiRetailers.length > 0) {
            const mappedRetailers = apiRetailers.map(retailer => ({
                id: retailer.id.toString(),
                label: retailer.name,
                logo: retailer.logo || `/images/retailers/logo-${retailer.name.toLowerCase().replace(/\s+/g, '')}.svg`,
                category: retailer.category
            }));

            setRetailers(mappedRetailers);
            setAllRetailers(mappedRetailers);
        }
    }, [apiRetailers]);

    useEffect(() => {
        if (apiRetailers && apiRetailers.length > 0) {
            const mappedRetailers = apiRetailers.map(retailer => ({
                id: retailer.id.toString(),
                label: retailer.name,
                logo: retailer.logo || `/images/retailers/logo-${retailer.name.toLowerCase().replace(/\s+/g, '')}.svg`,
                category: retailer.category
            }));

            const mappedCategories = apiRetailers
                .map(retailer => ({
                    label: retailer.category,
                    value: retailer.category
                }))
                .filter((item, index, self) =>
                    index === self.findIndex(t => t.value === item.value)
                );

            setRetailers(mappedRetailers);
            setAllRetailers(mappedRetailers);
            setCategories(mappedCategories);
        }
    }, [apiRetailers]);

    useEffect(() => {
        if (selected && selected.length > 0) {
            const mappedSelectedRetailers = selected.map(retailerId => (retailerId));
            setSelectedRetailers(mappedSelectedRetailers);
        }
    }, [selected]);

    const handleSave = () => {
        const formData = new FormData();
        
        const retailer = {
            id: Number(selectedRetailer.id),
            customPopupMessage: customPopupMessage,
            tags: selectedTags,
            states: selectedStates
        }
        formData.append('retailersAction', 'updateRetailer');
        formData.append('retailer', JSON.stringify(retailer));
        submit(formData, { method: "post" });
        setIsLoading(true);
        setActiveTag(false);
        setActiveState(false);
    }

    const searchFilter = (searchValue: string) => {
        setSearchValue(searchValue);
        const filteredRetailers = allRetailers?.filter(retailer => searchValue === "" || retailer.label.toLowerCase().includes(searchValue.toLocaleLowerCase()));
        setRetailers(filteredRetailers);
        setActive(false);
    };

    const handleUpgradePlan = () => {
        const shopDomain = shopify.config?.shop;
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

    const handleEditRetailer = (id:string) => {
        setShowEditRetailer(true);
        setSelectedRetailer({
            ...selectedRetailer,
            id: id,
        })
        const formData = new FormData();
        formData.append('retailersAction', 'getRetailer');
        formData.append('retailerId', JSON.stringify(id));
        submit(formData, { method: "post" });
        setIsLoading(true);
        setActive(false);
    };

    const handleChange = (newChecked: boolean, id: string) => {
        // Prevent changes on basic plan
        setActive(false);
        if (!visibleRetailers) {
            return;
        }
        
        try {
            setIsLoading(true);

            retailersUpdateAction(id, newChecked);

            setTimeout(() => {
                setIsLoading(false);
            }, 500);
        } catch (err) {
            setError(err.message || "Failed to update retailers");
            setIsLoading(false);
        }
    };

    const handleCategoryChange = (selected: string[]) =>{
        setSelectedCategories(selected);
        const flieredRetialers = allRetailers?.filter(retailer => selected.includes(retailer?.category) || selected.length == 0);
        setRetailers(flieredRetialers);
    }

    const retailersUpdateAction = (id: string, checked: boolean) => {
        let checkedRetailers = selectedRetailers;
        
        if (checked) {
            if (!checkedRetailers.includes(id)) checkedRetailers.push(id);
        } else {
            checkedRetailers = checkedRetailers.filter(function (item) {
                return item !== id
            });
        }
        
        setSelectedRetailers(checkedRetailers);
        const formData = new FormData();
        formData.append('retailersAction', 'updateRetailers');
        formData.append('retailers', JSON.stringify(checkedRetailers));

        submit(formData, { method: "post" });
    };

    return !loaderData ? (
        <Skeleton />
    ) : (
        <Page title="Major Retailers">
            {isLoading && (<LoadingScreen />)}
            <Card>
                <BlockStack gap="400">
                    {/* {isLoading && (
                        <Box paddingBlockStart="200" paddingBlockEnd="200">
                            <InlineStack gap="200" align="center">
                                <Spinner size="small" />
                                <Text as="p">Updating retailers...</Text>
                            </InlineStack>
                        </Box>
                    )} */}

                    {error && (
                        <Banner
                            title="There was an issue updating retailers"
                            status="critical"
                            onDismiss={() => setError("")}
                        >
                            <p>{error}</p>
                        </Banner>
                    )}
                    <Box paddingBlockStart="400">
                        <BlockStack gap="200">
                            <InlineStack gap="200" blockAlign="center">
                                <Text as="h4" variant="headingLg">Major Retailers</Text>
                                <Tooltip content="If an integration is toggled on, all locations nationwide for that retailer will display on your map. If there are new or closed locations for a retailer, they will be updated automatically on your map."><Icon source={QuestionCircleIcon} /></Tooltip>
                            </InlineStack>
                            <Text as="p">Select which popular retail stores to show on your map</Text>
                            <BlockStack>
                                <Box paddingBlockStart="150" paddingBlockEnd="150" paddingInlineStart="200" paddingInlineEnd="200">
                                    <TextField
                                        value={searchValue}
                                        onChange={(newValue) => searchFilter(newValue)}
                                        placeholder="Search"
                                        autoComplete="off"
                                        clearButton
                                        showClearButton
                                        prefix={<Icon source={SearchIcon} color="base" />}
                                    />
                                </Box>
                                <Box paddingBlockStart="150" paddingBlockEnd="150" paddingInlineStart="200" paddingInlineEnd="200">
                                    <InlineStack gap="400" align="start" blockAlign="start">
                                        <div style={{ position: "relative" }}>
                                            <Button size={"micro"} onClick={handleClick}><InlineStack gap="100" blockAlign="center">Retail Categories<Icon source={active ? ChevronDownIcon : ChevronUpIcon} /></InlineStack></Button>
                                            {active ? <div style={{ position: "absolute", width: "max-content", background: "white", overflowY:"scroll", maxHeight:"200px", scrollbarWidth: "thin", top: "30px", zIndex: "1", borderRadius: "12px", padding: "12px", boxShadow: "1px 0 0 0 rgba(0, 0, 0, 0.13) inset, -1px 0 0 0 rgba(0, 0, 0, 0.13) inset, 0 -1px 0 0 rgba(0, 0, 0, 0.17) inset, 0 1px 0 0 rgba(204, 204, 204, 0.50) inset, 0 4px 6px -2px rgba(26, 26, 26, 0.20)" }}>
                                                <ChoiceList
                                                    allowMultiple
                                                    title=""
                                                    choices={categories}
                                                    selected={selectedCategories}
                                                    onChange={selected => handleCategoryChange(selected)}
                                                />
                                                <Button variant={"monochromePlain"} onClick={() => handleRemove('all')} disabled={selectedCategories.length == 0}>Clear</Button>
                                            </div> : <></>}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            {selectedCategories.length > 0 && (
                                                <InlineStack gap="200" blockAlign="center">
                                                    {selectedCategories.map((value) => {
                                                        const option = categories?.find((o) => o.value === value);
                                                        return (
                                                            <Tag key={value} onRemove={() => handleRemove(value)} size={"large"}>
                                                                {option?.label || value}
                                                            </Tag>
                                                        );
                                                    })}
                                                </InlineStack>
                                            )}
                                        </div>
                                    </InlineStack>
                                </Box>
                            </BlockStack>
                        </BlockStack>
                        <Divider></Divider>
                    </Box>

                    {(!visibleRetailers) ? (
                        <Box paddingBlockStart="400">
                            <Banner
                                title="Upgrade Required"
                                status="warning"
                                action={{
                                    content: 'Upgrade My Plan',
                                    onAction: () => handleUpgradePlan && handleUpgradePlan()
                                }}
                            >
                                <p>National Retailers feature is only available on the Business Plus plan. Upgrade your plan to access this feature.</p>
                            </Banner>
                        </Box>) : <></>
                    }

                    <div style={{
                        maxHeight: "60vh",
                        overflowY: "auto",
                        scrollbarWidth: "thin",
                        paddingRight: "24px"
                    }}>
                        <Box>
                            <Grid columns={{ xs: 2, sm: 3, md: 3, lg: 4, xl: 4 }} gap="8">
                                {retailers.map((retailer) => (
                                    <Grid.Cell key={'retailer-' + retailer.id}>
                                        <div style={{
                                            display: 'flex',
                                            gap: 16,
                                            height: '100%',
                                            justifyContent: 'center',
                                            alignItems: 'space-between',
                                            border: '1px solid #dfe3e8',
                                            borderRadius: '8px',
                                            flexDirection: 'column',
                                            cursor: (!visibleRetailers) ? 'not-allowed' : 'pointer',
                                            backgroundColor: (!visibleRetailers) ? 'var(--p-color-bg-surface-disabled)' : 'transparent',
                                            padding: '12px'
                                        }}>
                                            <div style={{ height: '100%', display: 'flex', alignItems: 'center' }} className='retailerCheckbox'>
                                                <Checkbox
                                                    id={retailer.id}
                                                    label={
                                                        <div style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            marginLeft: '-13px',
                                                            height: '100%',
                                                            width: '100%',
                                                            opacity: (!visibleRetailers) ? 0.5 : 1
                                                        }}>
                                                            {retailer.logo ? (
                                                                <img
                                                                    src={retailer.logo}
                                                                    alt={retailer.label}
                                                                    style={{
                                                                        objectPosition: 'center',
                                                                        maxWidth: '100%',
                                                                        width: '120px',
                                                                        maxHeight: '42px',
                                                                        objectFit: 'contain',
                                                                        filter: (!visibleRetailers) ? 'grayscale(100%)' : 'none'
                                                                    }}
                                                                />
                                                            ) : (
                                                                <Text variant="bodyMd" tone={(!visibleRetailers) ? 'subdued' : undefined}>
                                                                    {retailer.label}
                                                                </Text>
                                                            )}
                                                        </div>
                                                    }
                                                    checked={selectedRetailers?.includes(retailer.id)}
                                                    onChange={(checked) => handleChange(checked, retailer.id)}
                                                    disabled={isLoading || (!visibleRetailers)}
                                                />
                                            </div>
                                            <div style={{ width: 'max-content', margin: 'auto' }}>
                                                <Button onClick={() => handleEditRetailer(retailer.id)} disabled={!selectedRetailers?.includes(retailer.id)}>
                                                    Edit Retailer
                                                </Button>
                                            </div>
                                        </div>
                                    </Grid.Cell>
                                ))}
                            </Grid>
                        </Box>
                    </div>

                    <Box>
                        <Card>
                            <InlineStack wrap={false} gap="200" blockAlign='center'>
                                <Box background="bg-fill-info" padding="100" borderRadius='200'>
                                    <Icon source={StoreManagedIcon} />
                                </Box>
                                <div className='responsiveStack'>
                                    <Box>
                                        <Text as='p' variant='bodyMd'>We are actively adding new retailers! Not seeing a retailer you need? Submit a request for one here!</Text>
                                    </Box>
                                    <Box>
                                        <Button url='https://www.h1-apps.com/request-a-retailer' target='_blank'><span style={{ whiteSpace: 'nowrap' }}>Request a Retailer</span></Button>
                                    </Box>
                                </div>
                            </InlineStack>
                        </Card>
                    </Box>
                </BlockStack>
            </Card>
            <Modal
                open={showEditRetailer}
                onClose={() => {
                    setShowEditRetailer(false);
                    setSelectedRetailer([]);
                    setSelectedStates([]);
                    setSelectedTags([]);
                    setCustomPopupMessage("");
                    setActiveTag(false);
                    setActiveState(false);
                }}
                title="Edit Retailer"
                primaryAction={{
                    content: "Save",
                    onAction: () => {
                        handleSave();
                    }
                }}
                secondaryActions={[{
                    content: "Cancel",
                    onAction: () => {
                        setShowEditRetailer(false);
                        setSelectedRetailer([]);
                        setSelectedStates([]);
                        setSelectedTags([]);
                        setCustomPopupMessage("");
                        setActiveTag(false);
                        setActiveState(false);
                    }
                }]}
            >
                <Modal.Section>
                    {isLoading && (<LoadingScreen />)}
                    <BlockStack gap="400">
                        <BlockStack gap="100">
                            <InlineStack gap="150" blockAlign="center">
                                <Text as='h4'>Limit Retailer Location Visibility by State:</Text>
                                <Tooltip content="If you only want retailers to show in specific states on your map rather than the whole United States, you can set the states where you want them to show using the drop down below."><Icon source={QuestionCircleIcon} /></Tooltip>
                            </InlineStack>
                            <div style={{ position: "relative" }} className='selectState'>

                                <Button onClick={handleClickState} ><InlineStack  blockAlign="center" align='space-between'>Select States that are available<Icon source={activeState ? ChevronDownIcon : ChevronUpIcon} /></InlineStack></Button>
                                {activeState?<div style={{
                                    position: "absolute",
                                    top: "35px",
                                    right: "0px",
                                    maxHeight: "20vh",
                                    overflowY: "auto",
                                    overflowX: "hidden",
                                    scrollbarWidth: "thin",
                                    borderRadius: "12px", padding: "12px", boxShadow: "1px 0 0 0 rgba(0, 0, 0, 0.13) inset, -1px 0 0 0 rgba(0, 0, 0, 0.13) inset, 0 -1px 0 0 rgba(0, 0, 0, 0.17) inset, 0 1px 0 0 rgba(204, 204, 204, 0.50) inset, 0 4px 6px -2px rgba(26, 26, 26, 0.20)",
                                    background: "white",
                                    zIndex: "30"
                                }}>
                                    <ChoiceList
                                        title=''
                                        choices={states}
                                        allowMultiple
                                        selected={selectedStates}
                                        onChange={setSelectedStates}
                                    />
                                </div>:<></>}
                            </div>
                        </BlockStack>
                        <Divider />
                        <Box paddingBlockEnd="400"> 
                            <BlockStack gap="200">
                                <InlineStack blockAlign="end" align='space-between'>
                                    <InlineStack gap="150" blockAlign="center">
                                        <Text as='h4'>Tags:</Text>
                                        <Tooltip content="If you want to tag a retailer so users can filter to find the retailer more easily on your map, you can tag it here. You will have to set up all tags in 'Settings' before it's accessible in the list."><Icon source={QuestionCircleIcon} /></Tooltip>
                                    </InlineStack>
                                    <div style={{ position: "relative" }}>
                                        <Button size={"micro"} icon={ProductIcon} onClick={handleClickTag}><InlineStack gap="100" blockAlign="center">Add Tags<Icon source={activeTag ? ChevronDownIcon : ChevronUpIcon} /></InlineStack></Button>
                                        {activeTag ? <div style={{ position: "absolute", width: "max-content", background: "white", top: "30px", right: "0", zIndex: "30", borderRadius: "12px", padding: "12px", boxShadow: "1px 0 0 0 rgba(0, 0, 0, 0.13) inset, -1px 0 0 0 rgba(0, 0, 0, 0.13) inset, 0 -1px 0 0 rgba(0, 0, 0, 0.17) inset, 0 1px 0 0 rgba(204, 204, 204, 0.50) inset, 0 4px 6px -2px rgba(26, 26, 26, 0.20)" }}>
                                            <ChoiceList
                                                allowMultiple
                                                title=""
                                                choices={tags}
                                                selected={selectedTags}
                                                onChange={setSelectedTags}
                                            />
                                        </div> : <></>}
                                    </div>
                                </InlineStack>
                                <div style={{ flex: 1 }}>
                                    {selectedTags?.length > 0 && (
                                        <InlineStack gap="200" blockAlign="center">
                                            {selectedTags?.map((value) => {
                                                const option = tags.find((o) => o.value === value);
                                                return (
                                                    <Tag key={value} size={"large"}>
                                                        <InlineStack gap="100"><Icon source={ProductFilledIcon}/>{option?.label || value}<Icon source={ChevronDownIcon}/></InlineStack>
                                                    </Tag>
                                                );
                                            })}
                                        </InlineStack>
                                    )}
                                </div>
                            </BlockStack>
                        </Box>
                        <BlockStack gap="100">
                            <InlineStack gap="150" blockAlign="center">
                                <Text as='h4'>Custom Popup Message:</Text>
                                <Tooltip content="If you want to add a custom message to all the popups for a specific retailer such as 'Limited Quantity' or '10% Off!' you can add it here. Please note this will add the message to ALL popups for the retailer on your map."><Icon source={QuestionCircleIcon} /></Tooltip>
                            </InlineStack>
                            <TextField
                                label=""
                                placeholder=""
                                autoComplete="on"
                                value={customPopupMessage}
                                onChange={(value)=>setCustomPopupMessage(value)}
                            />
                        </BlockStack>
                    </BlockStack>
                </Modal.Section>
            </Modal>
        </Page>
    );
}