import put_on

# Build the scaffold in production mode and publish it under dist/prod/app.
put_on.install("scaffold", put_on.Mode.PROD, put_on.Kind.APP)
