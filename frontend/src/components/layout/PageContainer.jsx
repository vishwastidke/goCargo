const SIZES = {
  page: 'max-w-page',
  form: 'max-w-form',
};

export default function PageContainer({ size = 'page', className = '', children }) {
  return <div className={`mx-auto w-full  ${SIZES[size]} ${className}`}>{children}</div>;
}
