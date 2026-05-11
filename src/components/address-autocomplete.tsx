import { useState, useRef, useEffect, useCallback, useId } from "react";
import { setOptions, importLibrary } from "@googlemaps/js-api-loader";
import { useTranslation } from "react-i18next";
import { MapPin, PenLine } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export interface AddressFields {
  address: string;
  unit: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  placeId: string;
}

interface AddressAutocompleteProps {
  value: AddressFields;
  onChange: (fields: AddressFields) => void;
  placeholder?: string;
}

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_PLACES_API_KEY as
  | string
  | undefined;

const emptyAddress: AddressFields = {
  address: "",
  unit: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
  placeId: "",
};

let optionsSet = false;

/**
 * Address input with Google Places autocomplete.
 * Falls back to manual entry if the API key is missing or the user
 * clicks "Enter manually".
 */
export function AddressAutocomplete({
  value,
  onChange,
  placeholder = "Start typing an address...",
}: AddressAutocompleteProps) {
  const { t } = useTranslation();
  const fieldId = useId().replace(/:/g, "");
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [manual, setManual] = useState(!GOOGLE_API_KEY);
  const [loaded, setLoaded] = useState(false);

  // Load Google Maps Places library once
  useEffect(() => {
    if (!GOOGLE_API_KEY || loaded) return;

    if (!optionsSet) {
      setOptions({ key: GOOGLE_API_KEY, v: "weekly" });
      optionsSet = true;
    }

    importLibrary("places")
      .then(() => setLoaded(true))
      .catch(() => {
        setManual(true);
      });
  }, [loaded]);

  // Attach autocomplete to the input once the library is loaded
  useEffect(() => {
    if (!loaded || manual || !inputRef.current) return;

    // Clean up any previous instance before creating a new one
    if (autocompleteRef.current) {
      google.maps.event.clearInstanceListeners(autocompleteRef.current);
      autocompleteRef.current = null;
    }

    const ac = new google.maps.places.Autocomplete(inputRef.current, {
      types: ["address"],
      fields: ["address_components", "formatted_address", "place_id"],
    });
    inputRef.current.setAttribute("autocomplete", "new-password");

    ac.addListener("place_changed", () => {
      const place = ac.getPlace();
      if (!place.address_components) return;

      const parsed = parseAddressComponents(
        place.address_components,
        place.formatted_address ?? "",
        place.place_id ?? ""
      );
      onChange(parsed);
    });

    autocompleteRef.current = ac;

    return () => {
      google.maps.event.clearInstanceListeners(ac);
      autocompleteRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, manual]);

  const switchToManual = useCallback(() => {
    setManual(true);
    if (autocompleteRef.current) {
      google.maps.event.clearInstanceListeners(autocompleteRef.current);
      autocompleteRef.current = null;
    }
  }, []);

  const switchToAutocomplete = useCallback(() => {
    if (!GOOGLE_API_KEY) return;
    setManual(false);
    autocompleteRef.current = null;
    onChange(emptyAddress);
  }, [onChange]);

  // Manual entry mode
  if (manual) {
    return (
      <div className="space-y-3">
        <div className="space-y-2">
          <Label>{t("address.street")}</Label>
          <Input
            placeholder={t("address.streetPlaceholder")}
            value={value.address}
            name={`inventra-street-${fieldId}`}
            autoComplete="new-password"
            onChange={(e) => onChange({ ...value, address: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>{t("address.unit")}</Label>
          <Input
            placeholder={t("address.unitPlaceholder")}
            value={value.unit}
            name={`inventra-unit-${fieldId}`}
            autoComplete="new-password"
            onChange={(e) => onChange({ ...value, unit: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>{t("common.city")}</Label>
            <Input
              placeholder={t("address.cityPlaceholder")}
              value={value.city}
              name={`inventra-city-${fieldId}`}
              autoComplete="new-password"
              onChange={(e) => onChange({ ...value, city: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("common.state")}</Label>
            <Input
              placeholder={t("address.statePlaceholder")}
              value={value.state}
              name={`inventra-state-${fieldId}`}
              autoComplete="new-password"
              onChange={(e) => onChange({ ...value, state: e.target.value })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>{t("common.zipCode")}</Label>
            <Input
              placeholder={t("address.zipPlaceholder")}
              value={value.zipCode}
              name={`inventra-postal-${fieldId}`}
              autoComplete="new-password"
              onChange={(e) => onChange({ ...value, zipCode: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>{t("common.country")}</Label>
            <Input
              placeholder={t("address.countryPlaceholder")}
              value={value.country}
              name={`inventra-country-${fieldId}`}
              autoComplete="new-password"
              onChange={(e) => onChange({ ...value, country: e.target.value })}
            />
          </div>
        </div>
        {GOOGLE_API_KEY && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={switchToAutocomplete}
            className="text-xs"
          >
            <MapPin className="mr-1 h-3 w-3" />
            {t("address.searchInstead")}
          </Button>
        )}
      </div>
    );
  }

  // Autocomplete mode
  return (
    <div className="space-y-2">
      <Input
        ref={inputRef}
        placeholder={placeholder === "Start typing an address..." ? t("address.searchPlaceholder") : placeholder}
        defaultValue={value.address}
        name={`inventra-place-search-${fieldId}`}
        autoComplete="new-password"
      />
      <Input
        placeholder={t("address.unitOptionalPlaceholder")}
        value={value.unit}
        name={`inventra-place-unit-${fieldId}`}
        autoComplete="new-password"
        onChange={(e) => onChange({ ...value, unit: e.target.value })}
      />
      {value.city && (
        <p className="text-xs text-muted-foreground">
          {value.city}
          {value.state ? `, ${value.state}` : ""}
          {value.zipCode ? ` ${value.zipCode}` : ""}
          {value.country ? `, ${value.country}` : ""}
        </p>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={switchToManual}
        className="text-xs"
      >
        <PenLine className="mr-1 h-3 w-3" />
        {t("address.enterManually")}
      </Button>
    </div>
  );
}

/** Parse Google address_components into our flat structure */
function parseAddressComponents(
  components: google.maps.places.PlaceResult["address_components"],
  formattedAddress: string,
  placeId: string
): AddressFields {
  const get = (type: string) =>
    components?.find((c) => c.types.includes(type))?.long_name ?? "";
  const getShort = (type: string) =>
    components?.find((c) => c.types.includes(type))?.short_name ?? "";

  const streetNumber = get("street_number");
  const route = get("route");
  const address =
    streetNumber && route
      ? `${streetNumber} ${route}`
      : formattedAddress.split(",")[0] ?? formattedAddress;

  return {
    address,
    unit: get("subpremise"),
    city:
      get("locality") ||
      get("sublocality_level_1") ||
      get("administrative_area_level_2"),
    state: getShort("administrative_area_level_1"),
    zipCode: get("postal_code"),
    country: getShort("country"),
    placeId,
  };
}

export { emptyAddress };
