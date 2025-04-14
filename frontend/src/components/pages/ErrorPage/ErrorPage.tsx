interface Props {
  code: number;
}

const ErrorPage = function errorPage({ code }: Props) {
  return <div>{code}</div>;
};

export default ErrorPage;
