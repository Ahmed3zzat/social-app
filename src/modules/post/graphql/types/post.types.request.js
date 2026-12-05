import { GraphQLID, GraphQLNonNull } from "graphql";

// types of return of requests
export const onePostRequest = {
  id: {
    type: new GraphQLNonNull(GraphQLID),
  },
};
