import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import {
  ArrowLeftIcon,
  ExclamationTriangleIcon,
  PhotoIcon,
  TrashIcon,
  StarIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { propertiesAPI } from '../../services/api';
import { getImageUrl } from '../../utils/imageUrl';
import {
  MAX_PROPERTY_IMAGES,
  parsePropertyApiError,
  validateSelectedImageFiles,
} from '../../utils/propertyError';
import toast from 'react-hot-toast';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli',
  'Daman and Diu',
  'Lakshadweep',
  'Delhi',
  'Puducherry',
];

const AREA_UNITS = ['sq ft', 'sq yards', 'acres', 'gajj', 'sq meters', 'hectare'];

const DECIMAL_PATTERN = /^\d+(\.\d{1,2})?$/;

const BASE_CONTROL_CLASSES =
  'min-w-0 min-h-[44px] px-3 py-2.5 text-base sm:text-sm text-white placeholder-text-secondary border bg-midnight-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold focus:border-gold transition-colors';

const BASE_INPUT_CLASSES = `w-full ${BASE_CONTROL_CLASSES}`;

const UNIT_SELECT_CLASSES = `${BASE_CONTROL_CLASSES} border-midnight-600 w-28 sm:w-32 shrink-0`;

const getInputClasses = (hasError = false) =>
  `${BASE_INPUT_CLASSES} ${
    hasError
      ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
      : 'border-midnight-600'
  }`;

function PropertyForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = !!id;

  const errorDialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  const { data: propertyData } = useQuery(
    ['property', id],
    () => propertiesAPI.getById(id, { increment_view_count: 'false' }),
    { enabled: isEdit }
  );

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    property_type: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    country: 'India',
    area_sqft: '',
    area_unit: 'sq ft',
    floors: '',
    reserve_price: '',
    auction_date: '',
    status: 'upcoming',
    is_featured: false,
    estimated_market_value: '',
    built_up_area: '',
    built_up_area_unit: 'sq ft',
    total_area: '',
    total_area_unit: 'sq ft',
    emd: '',
    possession_type: '',
    application_end_date: '',
    map_embed_code: '',
  });

  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [coverImageId, setCoverImageId] = useState(null);
  const [imagesToRemove, setImagesToRemove] = useState([]);
  const [invalidFields, setInvalidFields] = useState({});
  const [inlineErrors, setInlineErrors] = useState([]);
  const [errorPopup, setErrorPopup] = useState(null);

  const openErrorPopup = useCallback((popup) => {
    setErrorPopup(popup);
  }, []);

  const closeErrorPopup = useCallback(() => {
    const dialog = errorDialogRef.current;
    if (dialog?.open) {
      dialog.close();
    } else {
      setErrorPopup(null);
    }
  }, []);

  // Sync React state with native <dialog> top-layer modal lifecycle
  useEffect(() => {
    const dialog = errorDialogRef.current;
    if (!dialog) return;

    if (errorPopup && !dialog.open) {
      dialog.showModal();
    } else if (!errorPopup && dialog.open) {
      dialog.close();
    }
  }, [errorPopup]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any"> (e.g. Safari/iOS WebKit)
  useEffect(() => {
    const dialog = errorDialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e) => {
      pressedOutsideRef.current = isOutside(e);
    };

    const handlePointerUp = (e) => {
      if (pressedOutsideRef.current && isOutside(e)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  useEffect(() => {
    if (propertyData?.data?.data?.property) {
      const prop = propertyData.data.data.property;
      setFormData({
        title: prop.title || '',
        description: prop.description || '',
        property_type: prop.property_type || '',
        address: prop.address || '',
        city: prop.city || '',
        state: prop.state || '',
        zip_code: prop.zip_code || '',
        country: prop.country || 'India',
        area_sqft: prop.area_sqft || '',
        area_unit: prop.area_unit || 'sq ft',
        floors: prop.floors || '',
        reserve_price: prop.reserve_price || '',
        auction_date: prop.auction_date ? prop.auction_date.split('T')[0] : '',
        status: prop.status || 'upcoming',
        is_featured: prop.is_featured || false,
        estimated_market_value: prop.estimated_market_value || '',
        built_up_area: prop.built_up_area || '',
        built_up_area_unit: prop.built_up_area_unit || 'sq ft',
        total_area: prop.total_area || '',
        total_area_unit: prop.total_area_unit || 'sq ft',
        emd: prop.emd || '',
        possession_type: prop.possession_type || '',
        application_end_date: prop.application_end_date ? prop.application_end_date.split('T')[0] : '',
        map_embed_code: prop.map_embed_code || '',
      });
      setExistingImages(prop.images || []);
      if (prop.images && prop.images.length > 0) {
        const coverImg = prop.images.find((img) => img.is_cover) || prop.images[0];
        setCoverImageId(coverImg.id);
      }
    }
  }, [propertyData]);

  const validateForm = () => {
    const errors = [];
    const fieldMap = {};

    const addError = (field, message) => {
      errors.push(message);
      if (field) fieldMap[field] = true;
    };

    if (!formData.title?.trim()) addError('title', 'Title is required');
    if (!formData.property_type?.trim()) addError('property_type', 'Property Type is required');
    if (!formData.address?.trim()) addError('address', 'Address is required');
    if (!formData.city?.trim()) addError('city', 'City is required');
    if (!formData.state?.trim()) addError('state', 'State is required');

    if (formData.zip_code && formData.zip_code.length !== 6) {
      addError('zip_code', 'Pin Code must be exactly 6 digits');
    }

    if (!String(formData.reserve_price ?? '').trim()) {
      addError('reserve_price', 'Reserve Price is required');
    } else if (!DECIMAL_PATTERN.test(String(formData.reserve_price).trim())) {
      addError('reserve_price', 'Reserve Price must be a valid number with up to 2 decimal places');
    } else if (Number(formData.reserve_price) > 9999999999999.99) {
      addError('reserve_price', 'Reserve Price exceeds the maximum allowed amount');
    }

    if (!String(formData.emd ?? '').trim()) {
      addError('emd', 'EMD (Earnest Money Deposit) is required');
    } else if (!DECIMAL_PATTERN.test(String(formData.emd).trim())) {
      addError('emd', 'EMD must be a valid number with up to 2 decimal places');
    }

    if (formData.estimated_market_value !== '' && !DECIMAL_PATTERN.test(String(formData.estimated_market_value).trim())) {
      addError('estimated_market_value', 'Estimated Market Value must be a valid number with up to 2 decimal places');
    }

    if (formData.area_sqft !== '' && !DECIMAL_PATTERN.test(String(formData.area_sqft).trim())) {
      addError('area_sqft', 'Area must be a valid number with up to 2 decimal places');
    }

    if (formData.built_up_area !== '' && !DECIMAL_PATTERN.test(String(formData.built_up_area).trim())) {
      addError('built_up_area', 'Built-Up Area must be a valid number with up to 2 decimal places');
    }

    if (formData.total_area !== '' && !DECIMAL_PATTERN.test(String(formData.total_area).trim())) {
      addError('total_area', 'Total Area must be a valid number with up to 2 decimal places');
    }

    if (formData.floors !== '' && (isNaN(Number(formData.floors)) || Number(formData.floors) < 0)) {
      addError('floors', 'Floors must be 0 or greater');
    }

    if (!formData.auction_date) {
      addError('auction_date', 'Auction Date is required');
    } else if (formData.status === 'upcoming') {
      const selectedAuctionDate = new Date(formData.auction_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedAuctionDate < today) {
        addError(
          'auction_date',
          'Auction Date must be today or in the future for "Upcoming" status.'
        );
      }
    }

    return { errors, fieldMap };
  };

  const createMutation = useMutation(
    (formDataToSend) => propertiesAPI.create(formDataToSend),
    {
      onSuccess: async () => {
        toast.success('Property created successfully!');
        setInlineErrors([]);
        setInvalidFields({});
        await queryClient.invalidateQueries({
          queryKey: ['properties'],
          refetchType: 'all',
        });
        setTimeout(() => {
          navigate('/admin/properties');
        }, 300);
      },
      onError: (error) => {
        const parsed = parsePropertyApiError(error, 'create');
        setInlineErrors(parsed.messages);
        openErrorPopup(parsed);
      },
    }
  );

  const updateMutation = useMutation(
    (formDataToSend) => propertiesAPI.update(id, formDataToSend),
    {
      onSuccess: async () => {
        toast.success('Property updated successfully!');
        setInlineErrors([]);
        setInvalidFields({});
        await queryClient.invalidateQueries({
          queryKey: ['properties'],
          refetchType: 'all',
        });
        await queryClient.invalidateQueries({
          queryKey: ['property', id],
          refetchType: 'all',
        });
        setTimeout(() => {
          navigate('/admin/properties');
        }, 300);
      },
      onError: (error) => {
        const parsed = parsePropertyApiError(error, 'update');
        setInlineErrors(parsed.messages);
        openErrorPopup(parsed);
      },
    }
  );

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (invalidFields[name]) {
      setInvalidFields((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleZipChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setFormData((prev) => ({
      ...prev,
      zip_code: value,
    }));
    if (invalidFields.zip_code) {
      setInvalidFields((prev) => {
        const next = { ...prev };
        delete next.zip_code;
        return next;
      });
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    // Reset input value so re-selecting the same image after removal still triggers onChange
    e.target.value = '';
    if (files.length === 0) return;

    const { acceptedFiles, errors } = validateSelectedImageFiles(
      files,
      images.length,
      MAX_PROPERTY_IMAGES
    );

    if (errors.length > 0) {
      openErrorPopup({
        title: 'Some Images Were Not Added',
        summary: 'Please review the image upload rules below:',
        messages: errors,
      });
    }

    acceptedFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages((prev) => [...prev, { file, data: reader.result }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveExistingImage = (imageId) => {
    const remainingImages = existingImages.filter((img) => img.id !== imageId);
    setExistingImages(remainingImages);
    setImagesToRemove((prev) => [...prev, imageId]);
    if (coverImageId === imageId) {
      setCoverImageId(remainingImages.length > 0 ? remainingImages[0].id : null);
    }
  };

  const handleRemoveNewImage = (removeIndex) => {
    setImages((prev) => prev.filter((_, i) => i !== removeIndex));
    if (coverImageId === `new-${removeIndex}`) {
      setCoverImageId(null);
    } else if (typeof coverImageId === 'string' && coverImageId.startsWith('new-')) {
      const currentIdx = parseInt(coverImageId.split('-')[1], 10);
      if (currentIdx > removeIndex) {
        setCoverImageId(`new-${currentIdx - 1}`);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { errors, fieldMap } = validateForm();
    if (errors.length > 0) {
      setInvalidFields(fieldMap);
      setInlineErrors(errors);
      openErrorPopup({
        title: 'Please Check Required Fields',
        summary: 'Fix the following before submitting:',
        messages: errors,
      });
      return;
    }

    setInvalidFields({});
    setInlineErrors([]);

    try {
      const submitFormData = new FormData();

      Object.keys(formData).forEach((key) => {
        submitFormData.append(key, formData[key]);
      });

      images.forEach((imageObj) => {
        submitFormData.append('images', imageObj.file);
      });

      if (coverImageId) {
        if (typeof coverImageId === 'string' && coverImageId.startsWith('new-')) {
          const newImageIndex = parseInt(coverImageId.split('-')[1], 10);
          submitFormData.append(
            'coverImage',
            JSON.stringify({
              type: 'new',
              index: newImageIndex,
            })
          );
        } else {
          submitFormData.append(
            'coverImage',
            JSON.stringify({
              type: 'existing',
              id: coverImageId,
            })
          );
        }
      }

      if (isEdit && imagesToRemove.length > 0) {
        submitFormData.append('removeImageIds', JSON.stringify(imagesToRemove));
      }

      if (isEdit) {
        updateMutation.mutate(submitFormData);
      } else {
        createMutation.mutate(submitFormData);
      }
    } catch (error) {
      console.error('Form processing error:', error);
      const parsed = parsePropertyApiError(error, isEdit ? 'update' : 'create');
      setInlineErrors(parsed.messages);
      openErrorPopup(parsed);
    }
  };

  const isSubmitting = createMutation.isLoading || updateMutation.isLoading;
  const auctionDateInPast =
    formData.status === 'upcoming' &&
    formData.auction_date &&
    new Date(formData.auction_date) < new Date(new Date().setHours(0, 0, 0, 0));

  return (
    <div className="w-full max-w-4xl mx-auto min-w-0">
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <button
          type="button"
          onClick={() => navigate('/admin/properties')}
          className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-gold min-h-[44px] -ml-1 px-1 mb-1 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Back to Properties</span>
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-white [text-wrap:balance]">
          {isEdit ? 'Edit Property' : 'Add New Property'}
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Fields marked with <span className="text-red-400">*</span> are required.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full min-w-0 bg-midnight-800 rounded-xl shadow-lg border border-midnight-700 p-4 sm:p-6 space-y-6 sm:space-y-8"
      >
        {/* Inline Error Summary */}
        {inlineErrors.length > 0 && (
          <div
            role="alert"
            className="bg-red-900/20 border border-red-500/50 rounded-lg p-3.5 sm:p-4 break-words"
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <h2 className="text-sm sm:text-base font-sans font-semibold leading-snug text-red-400">
                Please fix the following errors:
              </h2>
              <button
                type="button"
                onClick={() => setInlineErrors([])}
                className="text-red-300 hover:text-white p-1 -m-1 shrink-0 min-h-[32px] min-w-[32px] flex items-center justify-center"
                aria-label="Dismiss error summary"
              >
                <XMarkIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="text-red-300 text-sm space-y-1">
              {inlineErrors.map((error, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-red-400 shrink-0">•</span>
                  <span className="min-w-0 break-words">{error}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Basic Information */}
        <section className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold leading-snug text-white mb-4 pb-2.5 border-b border-midnight-700">
            Basic Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="min-w-0">
              <label htmlFor="prop-title" className="block text-sm font-medium text-text-primary mb-1.5">
                Title <span className="text-red-400">*</span>
              </label>
              <input
                id="prop-title"
                type="text"
                name="title"
                required
                aria-invalid={!!invalidFields.title}
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g., 3BHK Apartment in Sector 62"
                enterKeyHint="next"
                className={getInputClasses(!!invalidFields.title)}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-type" className="block text-sm font-medium text-text-primary mb-1.5">
                Property Type <span className="text-red-400">*</span>
              </label>
              <select
                id="prop-type"
                name="property_type"
                required
                aria-invalid={!!invalidFields.property_type}
                value={formData.property_type}
                onChange={handleChange}
                className={getInputClasses(!!invalidFields.property_type)}
              >
                <option value="">Select Type</option>
                <option value="flat">Flat</option>
                <option value="house">House</option>
                <option value="apartment">Apartment</option>
                <option value="land">Land</option>
                <option value="commercial">Commercial</option>
                <option value="villa">Villa</option>
              </select>
            </div>

            <div className="md:col-span-2 min-w-0">
              <label htmlFor="prop-description" className="block text-sm font-medium text-text-primary mb-1.5">
                Description
              </label>
              <textarea
                id="prop-description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                placeholder="Describe key highlights, amenities, and condition"
                className={getInputClasses(false)}
              />
            </div>
          </div>
        </section>

        {/* Location */}
        <section className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold leading-snug text-white mb-4 pb-2.5 border-b border-midnight-700">
            Location
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="md:col-span-2 min-w-0">
              <label htmlFor="prop-address" className="block text-sm font-medium text-text-primary mb-1.5">
                Address <span className="text-red-400">*</span>
              </label>
              <input
                id="prop-address"
                type="text"
                name="address"
                required
                autoComplete="street-address"
                aria-invalid={!!invalidFields.address}
                value={formData.address}
                onChange={handleChange}
                placeholder="Street, building, landmark"
                enterKeyHint="next"
                className={getInputClasses(!!invalidFields.address)}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-city" className="block text-sm font-medium text-text-primary mb-1.5">
                City <span className="text-red-400">*</span>
              </label>
              <input
                id="prop-city"
                type="text"
                name="city"
                required
                autoComplete="address-level2"
                aria-invalid={!!invalidFields.city}
                value={formData.city}
                onChange={handleChange}
                placeholder="Enter city"
                enterKeyHint="next"
                className={getInputClasses(!!invalidFields.city)}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-state" className="block text-sm font-medium text-text-primary mb-1.5">
                State <span className="text-red-400">*</span>
              </label>
              <select
                id="prop-state"
                name="state"
                required
                autoComplete="address-level1"
                aria-invalid={!!invalidFields.state}
                value={formData.state}
                onChange={handleChange}
                className={getInputClasses(!!invalidFields.state)}
              >
                <option value="">Select State</option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-zip" className="block text-sm font-medium text-text-primary mb-1.5">
                Pin Code (6 digits)
              </label>
              <input
                id="prop-zip"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                name="zip_code"
                aria-invalid={!!invalidFields.zip_code}
                value={formData.zip_code}
                onChange={handleZipChange}
                maxLength={6}
                placeholder="Enter 6-digit pin code"
                enterKeyHint="next"
                className={getInputClasses(!!invalidFields.zip_code)}
              />
              {formData.zip_code && formData.zip_code.length !== 6 && (
                <p className="text-xs text-red-400 mt-1">Pin code must be 6 digits</p>
              )}
            </div>

            <div className="md:col-span-2 min-w-0">
              <label htmlFor="prop-map" className="block text-sm font-medium text-text-primary mb-1.5">
                Google Maps Embed Code (Optional)
              </label>
              <textarea
                id="prop-map"
                name="map_embed_code"
                value={formData.map_embed_code}
                onChange={handleChange}
                rows={3}
                placeholder="Paste the complete iframe embed code from Google Maps"
                className={`${getInputClasses(false)} font-mono break-all sm:text-xs`}
              />
              <p className="text-xs text-text-muted mt-1 leading-relaxed">
                In Google Maps: tap &apos;Share&apos; → &apos;Embed a map&apos; → Copy the iframe code.
              </p>
            </div>
          </div>
        </section>

        {/* Property Details */}
        <section className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold leading-snug text-white mb-4 pb-2.5 border-b border-midnight-700">
            Property Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {/* Area */}
            <div className="min-w-0">
              <label htmlFor="prop-area" className="block text-sm font-medium text-text-primary mb-1.5">
                Area
              </label>
              <div className="flex gap-2 w-full min-w-0">
                <input
                  id="prop-area"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  name="area_sqft"
                  aria-invalid={!!invalidFields.area_sqft}
                  value={formData.area_sqft}
                  onChange={handleChange}
                  placeholder="Enter value"
                  className={`${getInputClasses(!!invalidFields.area_sqft)} flex-1`}
                />
                <select
                  name="area_unit"
                  aria-label="Area unit"
                  value={formData.area_unit}
                  onChange={handleChange}
                  className={UNIT_SELECT_CLASSES}
                >
                  {AREA_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Built-Up Area */}
            <div className="min-w-0">
              <label htmlFor="prop-built-up-area" className="block text-sm font-medium text-text-primary mb-1.5">
                Built-Up Area
              </label>
              <div className="flex gap-2 w-full min-w-0">
                <input
                  id="prop-built-up-area"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  name="built_up_area"
                  aria-invalid={!!invalidFields.built_up_area}
                  value={formData.built_up_area}
                  onChange={handleChange}
                  placeholder="Enter value"
                  className={`${getInputClasses(!!invalidFields.built_up_area)} flex-1`}
                />
                <select
                  name="built_up_area_unit"
                  aria-label="Built-up area unit"
                  value={formData.built_up_area_unit}
                  onChange={handleChange}
                  className={UNIT_SELECT_CLASSES}
                >
                  {AREA_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Total Area */}
            <div className="min-w-0">
              <label htmlFor="prop-total-area" className="block text-sm font-medium text-text-primary mb-1.5">
                Total Area
              </label>
              <div className="flex gap-2 w-full min-w-0">
                <input
                  id="prop-total-area"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  name="total_area"
                  aria-invalid={!!invalidFields.total_area}
                  value={formData.total_area}
                  onChange={handleChange}
                  placeholder="Enter value"
                  className={`${getInputClasses(!!invalidFields.total_area)} flex-1`}
                />
                <select
                  name="total_area_unit"
                  aria-label="Total area unit"
                  value={formData.total_area_unit}
                  onChange={handleChange}
                  className={UNIT_SELECT_CLASSES}
                >
                  {AREA_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Floors */}
            <div className="min-w-0">
              <label htmlFor="prop-floors" className="block text-sm font-medium text-text-primary mb-1.5">
                Floors
              </label>
              <input
                id="prop-floors"
                type="number"
                inputMode="numeric"
                min="0"
                name="floors"
                aria-invalid={!!invalidFields.floors}
                value={formData.floors}
                onChange={handleChange}
                placeholder="e.g., 2"
                className={getInputClasses(!!invalidFields.floors)}
              />
            </div>
          </div>
        </section>

        {/* Auction Details */}
        <section className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold leading-snug text-white mb-4 pb-2.5 border-b border-midnight-700">
            Auction Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="min-w-0">
              <label htmlFor="prop-reserve-price" className="block text-sm font-medium text-text-primary mb-1.5">
                Reserve Price (₹) <span className="text-red-400">*</span>
              </label>
              <input
                id="prop-reserve-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                name="reserve_price"
                required
                aria-invalid={!!invalidFields.reserve_price}
                value={formData.reserve_price}
                onChange={handleChange}
                placeholder="Enter reserve price"
                className={getInputClasses(!!invalidFields.reserve_price)}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-market-value" className="block text-sm font-medium text-text-primary mb-1.5">
                Estimated Market Value (₹)
              </label>
              <input
                id="prop-market-value"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                name="estimated_market_value"
                aria-invalid={!!invalidFields.estimated_market_value}
                value={formData.estimated_market_value}
                onChange={handleChange}
                placeholder="Enter market value"
                className={getInputClasses(!!invalidFields.estimated_market_value)}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-emd" className="block text-sm font-medium text-text-primary mb-1.5">
                EMD - Earnest Money Deposit (₹) <span className="text-red-400">*</span>
              </label>
              <input
                id="prop-emd"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                name="emd"
                required
                aria-invalid={!!invalidFields.emd}
                value={formData.emd}
                onChange={handleChange}
                placeholder="Enter EMD amount"
                className={getInputClasses(!!invalidFields.emd)}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-auction-date" className="block text-sm font-medium text-text-primary mb-1.5">
                Auction Date <span className="text-red-400">*</span>
              </label>
              <input
                id="prop-auction-date"
                type="date"
                name="auction_date"
                required
                aria-invalid={!!invalidFields.auction_date}
                value={formData.auction_date}
                onChange={handleChange}
                className={`${getInputClasses(!!invalidFields.auction_date)} max-w-full`}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-app-end-date" className="block text-sm font-medium text-text-primary mb-1.5">
                Application End Date
              </label>
              <input
                id="prop-app-end-date"
                type="date"
                name="application_end_date"
                value={formData.application_end_date}
                onChange={handleChange}
                className={`${getInputClasses(false)} max-w-full`}
              />
            </div>

            <div className="min-w-0">
              <label htmlFor="prop-possession" className="block text-sm font-medium text-text-primary mb-1.5">
                Possession Type
              </label>
              <select
                id="prop-possession"
                name="possession_type"
                value={formData.possession_type}
                onChange={handleChange}
                className={getInputClasses(false)}
              >
                <option value="">Select Possession Type</option>
                <option value="Physical Possession">Physical Possession</option>
                <option value="Symbolic Possession">Symbolic Possession</option>
                <option value="NA">NA</option>
              </select>
            </div>

            {isEdit && (
              <div className="min-w-0">
                <label htmlFor="prop-status" className="block text-sm font-medium text-text-primary mb-1.5">
                  Status
                </label>
                <select
                  id="prop-status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className={getInputClasses(false)}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="sold">Sold</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                {auctionDateInPast && (
                  <p className="text-xs text-amber-400 mt-1.5 leading-relaxed">
                    Auction date is in the past. To mark as Upcoming, pick today or a future date.
                  </p>
                )}
              </div>
            )}

            <div className="flex items-end min-w-0">
              <label
                htmlFor="prop-featured"
                className="flex items-center gap-3 w-full min-h-[44px] px-3 py-2 rounded-lg border border-midnight-600 bg-midnight-700/60 cursor-pointer select-none hover:border-gold/60 transition-colors"
              >
                <input
                  id="prop-featured"
                  type="checkbox"
                  name="is_featured"
                  checked={formData.is_featured}
                  onChange={handleChange}
                  className="h-5 w-5 accent-gold border-midnight-600 rounded shrink-0"
                />
                <span className="text-sm font-medium text-text-primary">Featured Property</span>
              </label>
            </div>
          </div>
        </section>

        {/* Images */}
        <section className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold leading-snug text-white mb-4 pb-2.5 border-b border-midnight-700">
            Images
          </h2>

          {existingImages.length > 0 && (
            <div className="mb-5">
              <p className="text-sm text-text-secondary mb-2.5">Existing Images</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {existingImages.map((img) => {
                  const isCover = coverImageId === img.id;
                  return (
                    <div
                      key={img.id}
                      className={`min-w-0 rounded-lg overflow-hidden border bg-midnight-700 flex flex-col ${
                        isCover ? 'border-gold ring-1 ring-gold/60' : 'border-midnight-600'
                      }`}
                    >
                      <div className="relative aspect-square w-full bg-midnight-900">
                        <img
                          src={img.image_data || getImageUrl(img.image_url)}
                          alt="Property preview"
                          className="h-full w-full object-cover"
                        />
                        {isCover && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 text-[11px] font-bold text-midnight-950 bg-gold px-2 py-0.5 rounded shadow">
                            <StarIconSolid className="w-3 h-3" aria-hidden="true" />
                            Cover
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col min-[480px]:grid min-[480px]:grid-cols-2 gap-1.5 p-2 bg-midnight-800 border-t border-midnight-600">
                        <button
                          type="button"
                          onClick={() => setCoverImageId(img.id)}
                          className={`min-h-[38px] px-2 rounded text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                            isCover
                              ? 'bg-gold/20 text-gold border border-gold/40'
                              : 'bg-midnight-700 text-text-primary hover:bg-midnight-600'
                          }`}
                        >
                          {isCover ? (
                            <StarIconSolid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <StarIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span className="whitespace-nowrap">{isCover ? 'Cover' : 'Set Cover'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveExistingImage(img.id)}
                          aria-label="Remove existing image"
                          className="min-h-[38px] px-2 rounded text-xs font-medium inline-flex items-center justify-center gap-1 bg-red-600/90 text-white hover:bg-red-600 transition-colors"
                        >
                          <TrashIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="whitespace-nowrap">Remove</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {images.length > 0 && (
            <div className="mb-5">
              <p className="text-sm text-text-secondary mb-2.5">
                {isEdit ? 'New Images to Add' : 'Images to Upload'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((img, index) => {
                  const isCover = coverImageId === `new-${index}`;
                  return (
                    <div
                      key={`${img.file?.name || 'img'}-${index}`}
                      className={`min-w-0 rounded-lg overflow-hidden border bg-midnight-700 flex flex-col ${
                        isCover
                          ? 'border-gold ring-1 ring-gold/60'
                          : 'border-gold/50 border-dashed'
                      }`}
                    >
                      <div className="relative aspect-square w-full bg-midnight-900">
                        <img
                          src={img.data}
                          alt={`Selected property preview ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {isCover && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 text-[11px] font-bold text-midnight-950 bg-gold px-2 py-0.5 rounded shadow">
                            <StarIconSolid className="w-3 h-3" aria-hidden="true" />
                            Cover
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col min-[480px]:grid min-[480px]:grid-cols-2 gap-1.5 p-2 bg-midnight-800 border-t border-midnight-600">
                        <button
                          type="button"
                          onClick={() => setCoverImageId(`new-${index}`)}
                          className={`min-h-[38px] px-2 rounded text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors ${
                            isCover
                              ? 'bg-gold/20 text-gold border border-gold/40'
                              : 'bg-midnight-700 text-text-primary hover:bg-midnight-600'
                          }`}
                        >
                          {isCover ? (
                            <StarIconSolid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <StarIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span className="whitespace-nowrap">{isCover ? 'Cover' : 'Set Cover'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveNewImage(index)}
                          aria-label={`Remove selected image ${index + 1}`}
                          className="min-h-[38px] px-2 rounded text-xs font-medium inline-flex items-center justify-center gap-1 bg-red-600/90 text-white hover:bg-red-600 transition-colors"
                        >
                          <TrashIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="whitespace-nowrap">Remove</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <span className="block text-sm font-medium text-text-primary mb-2">
              Add New Images
            </span>
            <label
              htmlFor="property-images-input"
              className="flex flex-col items-center justify-center gap-2 w-full min-h-[112px] px-4 py-5 border-2 border-dashed border-midnight-600 hover:border-gold/70 bg-midnight-700/50 rounded-xl cursor-pointer text-center transition-colors"
            >
              <PhotoIcon className="w-8 h-8 text-gold shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold text-white">
                Tap to choose photos
              </span>
              <span className="text-xs text-text-muted">
                JPG, PNG, GIF, or WebP • Max 10 MB each
              </span>
              <input
                id="property-images-input"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                multiple
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
            <div className="mt-2.5 flex flex-col sm:flex-row sm:justify-between gap-1 text-xs sm:text-sm">
              <p className="text-xs sm:text-sm text-text-muted">
                Up to {MAX_PROPERTY_IMAGES} images per upload
              </p>
              <p className="text-xs sm:text-sm text-text-primary font-medium">
                Images selected: {images.length} / {MAX_PROPERTY_IMAGES}
              </p>
            </div>
          </div>
        </section>

        {/* Submit Buttons */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-midnight-700">
          <button
            type="button"
            onClick={() => navigate('/admin/properties')}
            className="w-full sm:w-auto min-h-[48px] px-6 py-2.5 border border-midnight-600 rounded-lg text-text-primary font-medium hover:bg-midnight-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto min-h-[48px] px-6 py-2.5 bg-gold text-midnight-950 rounded-lg hover:bg-gold/90 disabled:opacity-60 font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            {isSubmitting && (
              <svg
                className="animate-spin h-4 w-4 text-midnight-950 shrink-0"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
            )}
            <span>
              {isSubmitting
                ? isEdit
                  ? 'Updating...'
                  : 'Uploading...'
                : isEdit
                ? 'Update Property'
                : 'Create Property'}
            </span>
          </button>
        </div>
      </form>

      {/* Native Accessible Modal Error Popup */}
      <dialog
        ref={errorDialogRef}
        closedby="any"
        aria-labelledby="property-error-title"
        aria-describedby="property-error-summary"
        onClose={(e) => {
          e.currentTarget.returnValue = '';
          setErrorPopup(null);
        }}
        className="w-[calc(100vw-1.5rem)] max-w-md max-h-[85dvh] m-auto p-0 rounded-2xl bg-midnight-800 border border-red-500/70 shadow-2xl text-white overflow-hidden"
      >
        {errorPopup && (
          <div className="flex flex-col max-h-[85dvh]">
            <div className="flex items-start gap-3 p-4 sm:p-5 pb-3 border-b border-midnight-700">
              <div className="w-10 h-10 rounded-full bg-red-500/15 border border-red-500/40 flex items-center justify-center shrink-0">
                <ExclamationTriangleIcon className="w-5 h-5 text-red-400" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <h1
                  id="property-error-title"
                  className="text-base sm:text-lg font-sans font-semibold leading-snug text-red-400 break-words"
                >
                  {errorPopup.title}
                </h1>
                <p
                  id="property-error-summary"
                  className="text-sm text-text-secondary mt-1 leading-relaxed break-words"
                >
                  {errorPopup.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={closeErrorPopup}
                aria-label="Close error popup"
                className="min-h-[40px] min-w-[40px] -mt-1 -mr-1 rounded-lg text-text-muted hover:text-white hover:bg-midnight-700 flex items-center justify-center shrink-0 transition-colors"
              >
                <XMarkIcon className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto flex-1">
              <div className="bg-red-950/50 border border-red-500/30 rounded-xl p-3.5">
                <ul className="space-y-2">
                  {errorPopup.messages.map((msg, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-red-200 leading-relaxed">
                      <span className="text-red-400 mt-0.5 shrink-0">•</span>
                      <span className="min-w-0 break-words">{msg}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 sm:p-5 pt-3 border-t border-midnight-700 bg-midnight-800 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
              <button
                type="button"
                autoFocus
                onClick={closeErrorPopup}
                className="w-full min-h-[48px] px-4 py-2.5 bg-red-600 hover:bg-red-500 active:scale-[0.99] text-white rounded-xl font-semibold text-sm sm:text-base transition-colors"
              >
                OK, Got It
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

export default PropertyForm;
