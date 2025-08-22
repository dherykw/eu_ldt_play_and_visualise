import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { MapsFormData } from '../../../../../src/models/maps.model';
import MapsFormMap from '../../../../../src/pages/Maps/MapsForms/MapsFormMap';

interface TestWrapperProps {
  // eslint-disable-next-line react/require-default-props
  readonly defaultValues?: MapsFormData;
  // eslint-disable-next-line react/require-default-props
  readonly validateNameMock?: (value: string) => Promise<boolean | string>;
  // eslint-disable-next-line react/require-default-props
  readonly isReadOnly?: boolean;
}

function TestWrapper({
  defaultValues,
  validateNameMock,
  isReadOnly = false,
}: TestWrapperProps): React.ReactElement {
  const { control, handleSubmit } = useForm<MapsFormData>({ defaultValues });
  const onSubmit = jest.fn();

  return (
    <form onSubmit={handleSubmit(onSubmit)} data-testid="maps-form-map">
      <MapsFormMap
        control={control}
        validateName={validateNameMock ?? jest.fn().mockResolvedValue(true)}
        isReadOnly={isReadOnly}
      />
      <button type="submit">Submit</button>
    </form>
  );
}

describe('MapsFormMap Component', () => {
  jest.setTimeout(10000);
  const TRANSLATION_PREFIX = 'domains.maps';
  const user = userEvent.setup();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render without crashing and display all fields', () => {
    render(<TestWrapper />);

    // Verify accordion titles
    expect(screen.getByText(`${TRANSLATION_PREFIX}.sections.mapInformation`)).toBeInTheDocument();
    expect(
      screen.getByText(`${TRANSLATION_PREFIX}.sections.mapStyleInformation`),
    ).toBeInTheDocument();

    // Verify input fields
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.description`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope`)).toBeInTheDocument();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style`)).toBeInTheDocument();

    // Verify default expanded state of accordions
    const mapInformationAccordion = screen
      .getByText(`${TRANSLATION_PREFIX}.sections.mapInformation`)
      .closest('.MuiAccordion-root');
    const mapStyleInformationAccordion = screen
      .getByText(`${TRANSLATION_PREFIX}.sections.mapStyleInformation`)
      .closest('.MuiAccordion-root');
    expect(mapInformationAccordion).toHaveClass('Mui-expanded');
    expect(mapStyleInformationAccordion).toHaveClass('Mui-expanded');
  });

  it('should display "Liberty" as the default selected value for the Style field', () => {
    render(<TestWrapper />);
    const styleSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style`);
    expect(styleSelect).toHaveDisplayValue('Liberty');
  });

  it('should allow selecting options for Scope field', async () => {
    render(<TestWrapper />);
    const scopeSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope`);
    await user.click(scopeSelect); // Open the select dropdown

    const publicOption = screen.getByRole('option', {
      name: `${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`,
    });
    await user.click(publicOption);
    expect(scopeSelect).toHaveDisplayValue(`${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`);

    await user.click(scopeSelect); // Re-open
    const restrictedOption = screen.getByRole('option', {
      name: `${TRANSLATION_PREFIX}.scopeTypes.RESTRICTED`,
    });
    await user.click(restrictedOption);
    expect(scopeSelect).toHaveDisplayValue(`${TRANSLATION_PREFIX}.scopeTypes.RESTRICTED`);

    await user.click(scopeSelect); // Re-open
    const privateOption = screen.getByRole('option', {
      name: `${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`,
    });
    await user.click(privateOption);
    expect(scopeSelect).toHaveDisplayValue(`${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`);
  });

  it('should disable input fields when isReadOnly is true', () => {
    render(<TestWrapper isReadOnly />);

    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.name`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.description`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.scope`)).toBeDisabled();
    expect(screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style`)).toBeDisabled();
  });

  it('should allow selecting options for Style field', async () => {
    render(<TestWrapper />);
    const styleSelect = screen.getByLabelText(`${TRANSLATION_PREFIX}.fields.style`);
    await user.click(styleSelect); // Open the select dropdown

    const positronOption = screen.getByRole('option', { name: 'Positron' });
    await user.click(positronOption);
    expect(styleSelect).toHaveDisplayValue('Positron');

    await user.click(styleSelect); // Re-open
    const brightOption = screen.getByRole('option', { name: 'Bright' });
    await user.click(brightOption);
    expect(styleSelect).toHaveDisplayValue('Bright');

    await user.click(styleSelect); // Re-open
    const libertyOption = screen.getByRole('option', { name: 'Liberty' });
    await user.click(libertyOption);
    expect(styleSelect).toHaveDisplayValue('Liberty');
  });
});
